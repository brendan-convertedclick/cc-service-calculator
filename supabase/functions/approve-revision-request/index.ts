// supabase/functions/approve-revision-request/index.ts
//
// Request:  POST { revision_request_id: string, sprint_points?: number }
//           sprint_points approves at a different time than was asked; the
//           ask stays on the row and approved_points records the change.
// Response: 200 { clickup_new_task_id, clickup_new_task_url }
//
// Approves a revision request: creates a NEW ClickUp task in the same list
// as the parent, with the same base name but the requested DFT/REV suffix
// swapped in (or appended, if the parent name has none), cloning the
// parent's assignees + custom field values. Admin or owner caller, or the
// requester themselves while AUTO_APPROVE_REQUESTS is on.
//
// A draft is never allowed to exist unlinked from the task it revises. Three
// separate traces, cheapest-to-lose last:
//   1. the new task's own description — written atomically with the create,
//      so it cannot fail on its own;
//   2. a native ClickUp task link, which is what a human actually sees in the
//      UI on BOTH tasks;
//   3. a REVISION:: audit comment on the parent.
// The row is only marked `approved` once (1) and (2) are both in place. If
// linking fails the task id is already persisted, so re-approving resumes at
// the link step instead of creating a duplicate draft.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cors, json } from "../_shared/helpers.ts";
import { createServiceRoleClient, createUserClient } from "../_shared/supabase-client.ts";
import { approverKind } from "../_shared/extension-logic.ts";
import { swapRevisionSuffix } from "../_shared/revision-logic.ts";
import { cuFetch, PRIORITY_NORMAL } from "../_shared/clickup.ts";
import { getOperatorClickupToken } from "../_shared/clickup-token.ts";
import { postChatMessage, mentionToken, approvalsChannel, CONVERTED_CLICK_CHANNEL_ID } from "../_shared/clickup-chat.ts";

type RevisionRow = {
  id: string;
  requester_id: string;
  client_id: string;
  parent_clickup_task_id: string;
  parent_task_name: string;
  revision_suffix: string;
  sprint_points: number | null;
  status: string;
  clickup_new_task_id: string | null;
  clickup_new_task_url: string | null;
};

type CuCustomField = { id: string; value?: unknown };

const POINT_MS = 15 * 60_000; // 1 sprint point = 15 minutes
const fmtHours = (pts: number) => `${Number(pts) / 4}h`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors() });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  try {
    const { revision_request_id, sprint_points: override } = (await req.json()) as {
      revision_request_id?: string;
      sprint_points?: number;
    };
    if (!revision_request_id) return json({ error: "revision_request_id required" }, 400);
    if (override !== undefined && !(Number.isFinite(override) && override > 0)) {
      return json({ error: "sprint_points must be a positive number" }, 400);
    }

    const supabase = createUserClient(req);
    // The approver's own ClickUp identity, not the shared PAT — see
    // approve-extension-request. Falls back to the shared PAT when the
    // approver hasn't connected ClickUp yet.
    const { token: clickupPat } = await getOperatorClickupToken(req);
    if (!clickupPat) return json({ error: "CLICKUP_PAT secret not set" }, 500);

    const callerEmail = (await supabase.auth.getUser()).data.user?.email ?? "";
    const { data: caller } = await supabase
      .from("team_members")
      .select("id, role")
      .eq("email", callerEmail)
      .maybeSingle();
    const callerRole = (caller as { role?: string } | null)?.role;
    if (!callerRole) return json({ error: "No team_members row for caller" }, 403);

    const { data: rowRaw, error: rowErr } = await supabase
      .from("revision_requests")
      .select("*")
      .eq("id", revision_request_id)
      .single();
    if (rowErr || !rowRaw) return json({ error: rowErr?.message ?? "Not found" }, 404);
    const row = rowRaw as unknown as RevisionRow;
    const callerId = (caller as { id: string }).id;
    const kind = approverKind(row.requester_id, { id: callerId, role: callerRole });
    if (!kind) return json({ error: "Admin or owner role required" }, 403);
    if (kind === "self" && override !== undefined) {
      return json({ error: "Only an admin or owner can change the time" }, 403);
    }
    // Staff have no UPDATE policy here, so a self-approval writes as the
    // service role, past the gate above.
    const writer = kind === "manager" ? supabase : createServiceRoleClient();
    // Null only on requests from before revisions carried a time (0199).
    const points = override ?? row.sprint_points;
    // `changed` drives the "you asked for" wording, so it needs an ask to
    // compare with; `record` also stores a time given to a legacy request.
    const changed = points !== null && row.sprint_points !== null && Number(points) !== Number(row.sprint_points);
    const record = points !== null && (row.sprint_points === null || changed);

    if (row.status === "approved") {
      return json({
        clickup_new_task_id: row.clickup_new_task_id,
        clickup_new_task_url: row.clickup_new_task_url,
        already_approved: true,
      });
    }
    if (row.status === "rejected") {
      return json({ error: "Revision already rejected" }, 400);
    }

    const { data: requesterRow } = await supabase
      .from("team_members")
      .select("full_name, clickup_user_id")
      .eq("id", row.requester_id)
      .single();
    const requester = requesterRow as { full_name: string; clickup_user_id: number | null } | null;

    const { data: clientRow } = await supabase
      .from("clients")
      .select("clickup_chat_channel_id")
      .eq("id", row.client_id)
      .single();
    const chatChannelId = approvalsChannel(
      (clientRow as { clickup_chat_channel_id?: string } | null)?.clickup_chat_channel_id
      ?? CONVERTED_CLICK_CHANNEL_ID,
    );

    const CU = {
      headers: { Authorization: clickupPat, "Content-Type": "application/json" },
    };

    const parentRes = await cuFetch(
      `https://api.clickup.com/api/v2/task/${row.parent_clickup_task_id}`,
      CU,
    );
    if (!parentRes.ok) {
      return json({ error: `ClickUp parent ${parentRes.status}: ${await parentRes.text()}` }, 502);
    }
    const parent = (await parentRes.json()) as {
      name: string;
      list?: { id: string };
      assignees?: Array<{ id: number }>;
      priority?: { id: string } | null;
      custom_fields?: CuCustomField[];
    };
    const parentListId = parent.list?.id;
    if (!parentListId) return json({ error: "Parent task has no list" }, 502);

    const parentUrl = `https://app.clickup.com/t/${row.parent_clickup_task_id}`;

    // Resume: a previous attempt created the task but didn't get as far as
    // linking it. Pick that task back up rather than creating a second draft.
    let created: { id: string; url: string };
    if (row.clickup_new_task_id) {
      created = {
        id: row.clickup_new_task_id,
        url: row.clickup_new_task_url ?? `https://app.clickup.com/t/${row.clickup_new_task_id}`,
      };
      // The task was made on an earlier attempt, perhaps at a different time.
      // Put this attempt's figure on it so the override is never dropped.
      // Best-effort, like the create's own points fallback.
      if (points) {
        const putRes = await cuFetch(`https://api.clickup.com/api/v2/task/${created.id}`, {
          ...CU,
          method: "PUT",
          body: JSON.stringify({ points, time_estimate: Math.round(points * POINT_MS) }),
        });
        if (!putRes.ok) console.warn(`[approve-revision-request] resume time PUT failed: ${putRes.status} ${await putRes.text()}`);
      }
    } else {
      const newName = swapRevisionSuffix(parent.name, row.revision_suffix);
      const customFields = (parent.custom_fields ?? [])
        .filter((f) => f.value !== null && f.value !== undefined)
        .map((f) => {
          const v = f.value as unknown;
          const value = typeof v === "object" && v !== null && "id" in v ? (v as { id: unknown }).id : v;
          return { id: f.id, value };
        });

      const createBody: Record<string, unknown> = {
        name: newName,
        // Written with the create so the draft is never readable without its
        // origin, even if the task-link call below fails.
        description:
          `Revision of [${parent.name}](${parentUrl}) → ${row.revision_suffix}\n\n---\n` +
          `REVISION:: ${JSON.stringify({
            revision_request_id: row.id,
            parent_task_id: row.parent_clickup_task_id,
          })}`,
        // Omit `status` — let ClickUp use the list's default (custom status
        // sets make hardcoding a value fail with CRTSK_001).
        custom_fields: customFields,
        // The parent's priority if it has one, else Normal: the daily dashboard
        // only shows tasks that carry a priority.
        priority: Number(parent.priority?.id) || PRIORITY_NORMAL,
      };
      if (parent.assignees?.length) {
        createBody.assignees = parent.assignees.map((a) => a.id);
      }
      if (points) {
        createBody.points = points;
        createBody.time_estimate = Math.round(points * POINT_MS);
      }

      const createUrl = `https://api.clickup.com/api/v2/list/${parentListId}/task`;
      let createRes = await cuFetch(createUrl, { ...CU, method: "POST", body: JSON.stringify(createBody) });
      // ClickUp refuses some point values (too large, or off the list's
      // scale). Retry once without them; time_estimate still carries the time.
      if (!createRes.ok && "points" in createBody) {
        console.warn(`[approve-revision-request] create failed with points (${createRes.status}: ${await createRes.text()}); retrying without points`);
        const { points: _dropped, ...noPoints } = createBody;
        createRes = await cuFetch(createUrl, { ...CU, method: "POST", body: JSON.stringify(noPoints) });
      }
      if (!createRes.ok) {
        return json({ error: `ClickUp create ${createRes.status}: ${await createRes.text()}` }, 502);
      }
      created = (await createRes.json()) as { id: string; url: string };

      // Persist BEFORE linking, leaving status at pending_admin. If the link
      // call fails, the id survives and the retry resumes above instead of
      // orphaning this task and creating another. supabase-js reports a
      // no-op success when RLS filters every row, so a zero-row result here
      // is fatal — without the id the retry would create a duplicate draft.
      const { data: stamped, error: stampErr } = await writer
        .from("revision_requests")
        .update({ clickup_new_task_id: created.id, clickup_new_task_url: created.url })
        .eq("id", row.id)
        .select("id");
      if (stampErr || !stamped || stamped.length === 0) {
        return json({
          error: `Draft ${created.id} created but could not be recorded against the request` +
            `${stampErr ? `: ${stampErr.message}` : " (no row updated)"}. ` +
            `Link it to ${parentUrl} by hand — re-approving would create a second draft.`,
          clickup_new_task_id: created.id,
          clickup_new_task_url: created.url,
        }, 500);
      }
    }

    // The link a human sees — shows on both tasks under "Linked tasks".
    // Hard requirement: no draft is approved without it.
    const linkRes = await cuFetch(
      `https://api.clickup.com/api/v2/task/${created.id}/link/${row.parent_clickup_task_id}`,
      // Endpoint takes no payload, but CU declares a JSON content-type — send
      // an empty object so the request is well-formed rather than a
      // zero-byte body labelled as JSON.
      { ...CU, method: "POST", body: "{}" },
    );
    if (!linkRes.ok) {
      return json({
        error: `Draft ${created.id} created but could not be linked to the parent ` +
          `(ClickUp ${linkRes.status}: ${await linkRes.text()}). Left unapproved — ` +
          `approve again to retry the link.`,
        clickup_new_task_id: created.id,
        clickup_new_task_url: created.url,
      }, 502);
    }

    // Close the superseded task so it drops out of "my open tasks" — otherwise
    // the requester can pick the stale task next time they submit a revision,
    // silently forking the DFT/REV chain instead of continuing it. Best-effort:
    // a failure here shouldn't block the approval, which already succeeded.
    try {
      const listRes = await cuFetch(`https://api.clickup.com/api/v2/list/${parentListId}`, CU);
      if (listRes.ok) {
        const listBody = (await listRes.json()) as { statuses?: Array<{ status: string; type: string }> };
        const closedStatus =
          listBody.statuses?.find((s) => s.type === "closed") ??
          listBody.statuses?.find((s) => s.type === "done");
        if (closedStatus) {
          await cuFetch(`https://api.clickup.com/api/v2/task/${row.parent_clickup_task_id}`, {
            ...CU,
            method: "PUT",
            body: JSON.stringify({ status: closedStatus.status }),
          });
        }
      }
    } catch (e) {
      console.warn(`[approve-revision-request] could not close superseded task ${row.parent_clickup_task_id}:`, e);
    }

    // Audit comment on the parent, mirroring EXTENSION::.
    await cuFetch(`https://api.clickup.com/api/v2/task/${row.parent_clickup_task_id}/comment`, {
      ...CU,
      method: "POST",
      body: JSON.stringify({
        comment_text:
          `REVISION:: ${JSON.stringify({
            revision_request_id: row.id,
            revision_suffix: row.revision_suffix,
            sprint_points: points,
            new_task_id: created.id,
            approved_by: callerEmail,
          })}`,
        notify_all: false,
      }),
    });

    const { error: updateErr } = await writer
      .from("revision_requests")
      .update({
        status: "approved",
        approver_id: kind === "manager" ? callerId : null,
        approved_at: new Date().toISOString(),
        clickup_new_task_id: created.id,
        clickup_new_task_url: created.url,
        approved_points: record ? points : null,
      })
      .eq("id", row.id);
    if (updateErr) {
      return json({
        error: `Task ${created.id} created but DB update failed: ${updateErr.message}`,
        clickup_new_task_id: created.id,
        clickup_new_task_url: created.url,
      }, 500);
    }

    // Confirm to the requester in chat that their revision went through.
    if (requester) {
      const mention = mentionToken({ clickupUserId: requester.clickup_user_id, name: requester.full_name });
      await postChatMessage(
        clickupPat,
        chatChannelId,
        changed
          ? `✅ ${mention} your revision was approved at ${fmtHours(points!)}. You asked for ${fmtHours(row.sprint_points!)}. "${row.parent_task_name}" → ${row.revision_suffix} · ${created.url}`
          : `✅ ${mention} your revision was approved: "${row.parent_task_name}" → ${row.revision_suffix}${points ? ` · ${fmtHours(points)}` : ""} · ${created.url}`,
      );
    }

    return json({ clickup_new_task_id: created.id, clickup_new_task_url: created.url });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
