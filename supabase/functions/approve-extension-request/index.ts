// supabase/functions/approve-extension-request/index.ts
//
// Request:  POST { extension_request_id: string, extra_points?: number }
//           extra_points grants a different amount of extra time than was
//           asked. The ask stays on the row; approved_extra_points records it.
//           Set on the admin leg of an owner-tier row, it travels up so the
//           owner approves the trimmed figure. Tier is NOT recomputed: an
//           owner-tier ask still goes to the owner however far it is trimmed.
// Response: 200 { due_date_applied? }
//
// Approves an extension request. Points and due-date asks are independent
// and a request may carry either or both:
//   - extra_points set      → adds the extra points onto the parent task's
//                              own Sprint Points field directly, + an audit
//                              comment (no subtask).
//   - requested_due_date set → PUTs the new due_date directly onto the parent
//                              task + an audit comment.
// Idempotent: re-approving an already-approved request is a no-op success.
//
// Two-stage: every request needing a human goes to the admin leg first. An
// admin approve on an owner-tier row *promotes* it to the owner queue
// (200 { promoted: true }) rather than pushing to ClickUp — the owner then
// approves again from /escalations. See _shared/extension-logic.ts.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cors, json } from "../_shared/helpers.ts";
import { createServiceRoleClient, createUserClient } from "../_shared/supabase-client.ts";
import {
  approverKind,
  decideApprovalAction,
  type ExtensionStatus,
  type ExtensionTier,
  type MemberRole,
} from "../_shared/extension-logic.ts";
import { cuFetch, PRIORITY_NORMAL } from "../_shared/clickup.ts";
import { getOperatorClickupToken } from "../_shared/clickup-token.ts";
import { postChatMessage, mentionToken, approvalsChannel, CONVERTED_CLICK_CHANNEL_ID } from "../_shared/clickup-chat.ts";

/** "YYYY-MM-DD" → ms epoch (UTC midnight), or null. */
function dateStrToMs(s: string | null | undefined): number | null {
  if (!s) return null;
  const ms = Date.parse(`${s}T00:00:00.000Z`);
  return Number.isNaN(ms) ? null : ms;
}

type ExtensionRow = {
  id: string;
  requester_id: string;
  client_id: string;
  parent_clickup_task_id: string;
  parent_task_name: string;
  extra_points: number | null;
  approved_extra_points: number | null;
  requested_due_date: string | null;
  due_date_reason: string | null;
  tier: ExtensionTier;
  reason: string | null;
  status: ExtensionStatus;
  clickup_subtask_id: string | null;
  clickup_subtask_url: string | null;
};

type Member = {
  id: string;
  full_name: string;
  email: string | null;
  clickup_user_id: number | null;
  role: string;
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors() });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  try {
    const { extension_request_id, extra_points: override } = (await req.json()) as {
      extension_request_id?: string;
      extra_points?: number;
    };
    if (!extension_request_id) return json({ error: "extension_request_id required" }, 400);
    if (override !== undefined && !(Number.isFinite(override) && override > 0)) {
      return json({ error: "extra_points must be a positive number" }, 400);
    }

    const supabase = createUserClient(req);
    // The approver's own ClickUp identity, not the shared PAT — otherwise the
    // approval lands in chat (and on the task) as whoever owns the secret,
    // crediting Brendan for a decision Lisa made. Falls back to the shared PAT
    // when the approver hasn't connected ClickUp yet.
    const { token: clickupPat } = await getOperatorClickupToken(req);
    if (!clickupPat) return json({ error: "CLICKUP_PAT secret not set" }, 500);

    const callerEmail = (await supabase.auth.getUser()).data.user?.email ?? "";
    const { data: callerRaw } = await supabase
      .from("team_members")
      .select("id, role, email")
      .eq("email", callerEmail)
      .maybeSingle();
    const caller = callerRaw as { id: string; role: MemberRole } | null;
    if (!caller?.role) return json({ error: "No team_members row for caller" }, 403);

    const { data: rowRaw, error: rowErr } = await supabase
      .from("extension_requests")
      .select("*")
      .eq("id", extension_request_id)
      .single();
    if (rowErr || !rowRaw) return json({ error: rowErr?.message ?? "Not found" }, 404);
    const row = rowRaw as unknown as ExtensionRow;
    // Time is only granted on a request that asked for some; a date-only
    // request has nothing to override.
    const extra = row.extra_points ? Number(override ?? row.approved_extra_points ?? row.extra_points) : null;
    const trimmed = extra !== null && extra !== Number(row.extra_points);

    const decision = decideApprovalAction(row, caller);
    if (decision.action === "denied") return json({ error: decision.reason }, 403);
    // A requester finalising their own row gets exactly what they asked for,
    // and the decision is recorded against nobody. Staff have no UPDATE policy
    // here, so the outcome is written as the service role, past the gate.
    const manager = approverKind(row.requester_id, caller) === "manager";
    if (!manager && override !== undefined) {
      return json({ error: "Only an admin or owner can change the time" }, 403);
    }
    const writer = manager ? supabase : createServiceRoleClient();
    if (decision.action === "already_approved") {
      return json({
        clickup_subtask_id: row.clickup_subtask_id,
        clickup_subtask_url: row.clickup_subtask_url,
        already_approved: true,
      });
    }

    // Admin leg on an owner-tier row: hand it to the owner queue, touch nothing
    // in ClickUp. The owner approves again from /escalations.
    if (decision.action === "promote") {
      const { data: promoted, error: promoteErr } = await supabase
        .from("extension_requests")
        .update({
          status: "pending_owner",
          admin_approver_id: caller.id,
          admin_approved_at: new Date().toISOString(),
          approved_extra_points: trimmed ? extra : null,
        })
        .eq("id", row.id)
        .select("id");
      if (promoteErr) return json({ error: promoteErr.message }, 500);
      // A zero-row update means RLS silently filtered it — never report success.
      if (!promoted || promoted.length === 0) {
        return json({ error: "Not permitted to promote this request" }, 403);
      }
      return json({ promoted: true, status: "pending_owner" });
    }

    const { data: requester, error: reqErr } = await supabase
      .from("team_members")
      .select("id, full_name, email, clickup_user_id, role")
      .eq("id", row.requester_id)
      .single();
    if (reqErr || !requester) return json({ error: "Requester not found" }, 400);
    const member = requester as unknown as Member;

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

    // No subtask — just bump the parent task's own Sprint Points directly.
    // (Previously created a linked subtask; that buried the extra points
    // somewhere other than the task everyone's actually looking at.)
    if (extra) {
      const parentRes = await cuFetch(
        `https://api.clickup.com/api/v2/task/${row.parent_clickup_task_id}`,
        CU,
      );
      if (!parentRes.ok) {
        return json({ error: `ClickUp parent ${parentRes.status}: ${await parentRes.text()}` }, 502);
      }
      const parent = (await parentRes.json()) as { points?: number | null };
      const newPoints = (parent.points ?? 0) + extra;

      const pointsRes = await cuFetch(
        `https://api.clickup.com/api/v2/task/${row.parent_clickup_task_id}`,
        { ...CU, method: "PUT", body: JSON.stringify({ points: newPoints }) },
      );
      if (!pointsRes.ok) {
        return json({ error: `ClickUp points update ${pointsRes.status}: ${await pointsRes.text()}` }, 502);
      }

      // Audit comment on the parent.
      await cuFetch(`https://api.clickup.com/api/v2/task/${row.parent_clickup_task_id}/comment`, {
        ...CU,
        method: "POST",
        body: JSON.stringify({
          comment_text:
            `EXTENSION:: ${JSON.stringify({
              extension_request_id: row.id,
              extra_points: extra,
              asked_extra_points: row.extra_points,
              tier: row.tier,
              new_points: newPoints,
            })}`,
          notify_all: false,
        }),
      });
    }

    // The daily dashboard only shows tasks that carry a priority. Give an
    // extended task Normal if it has none; never overwrite one somebody set.
    // Best-effort: a missed priority must not fail an approved extension.
    {
      const taskUrl = `https://api.clickup.com/api/v2/task/${row.parent_clickup_task_id}`;
      const res = await cuFetch(taskUrl, CU);
      if (res.ok) {
        const task = (await res.json()) as { priority?: unknown };
        if (!task.priority) {
          const putRes = await cuFetch(taskUrl, { ...CU, method: "PUT", body: JSON.stringify({ priority: PRIORITY_NORMAL }) });
          if (!putRes.ok) console.warn(`[approve-extension-request] priority PUT failed: ${putRes.status} ${await putRes.text()}`);
        }
      }
    }

    if (row.requested_due_date) {
      const dueMs = dateStrToMs(row.requested_due_date);
      if (dueMs === null) {
        return json({ error: `Invalid requested_due_date: ${row.requested_due_date}` }, 500);
      }

      // No subtask for a due-date push — PUT it straight onto the parent task.
      const dueRes = await cuFetch(
        `https://api.clickup.com/api/v2/task/${row.parent_clickup_task_id}`,
        { ...CU, method: "PUT", body: JSON.stringify({ due_date: dueMs, due_date_time: false }) },
      );
      if (!dueRes.ok) {
        return json({ error: `ClickUp due-date update ${dueRes.status}: ${await dueRes.text()}` }, 502);
      }

      // Audit comment on the parent, mirroring EXTENSION::.
      await cuFetch(`https://api.clickup.com/api/v2/task/${row.parent_clickup_task_id}/comment`, {
        ...CU,
        method: "POST",
        body: JSON.stringify({
          comment_text:
            `DUE_DATE_EXTENSION:: ${JSON.stringify({
              extension_request_id: row.id,
              requested_due_date: row.requested_due_date,
              due_date_reason: row.due_date_reason,
              tier: row.tier,
              approved_by: callerEmail,
            })}`,
          notify_all: false,
        }),
      });
    }

    const { data: finalised, error: updateErr } = await writer
      .from("extension_requests")
      .update({
        status: "approved",
        approver_id: manager ? caller.id : null,
        approved_at: new Date().toISOString(),
        approved_extra_points: trimmed ? extra : null,
      })
      .eq("id", row.id)
      .select("id");
    if (updateErr || !finalised || finalised.length === 0) {
      return json({
        error: `ClickUp updated but DB update failed: ${updateErr?.message ?? "blocked by RLS"}`,
      }, 500);
    }

    // Confirm to the requester in chat that their extension went through.
    const mention = mentionToken({ clickupUserId: member.clickup_user_id, name: member.full_name });
    const summaryParts: string[] = [];
    if (extra) summaryParts.push(trimmed ? `+${extra}pt (you asked +${row.extra_points}pt)` : `+${extra}pt`);
    if (row.requested_due_date) summaryParts.push(`due → ${row.requested_due_date}`);
    await postChatMessage(
      clickupPat,
      chatChannelId,
      `✅ ${mention} your extension was approved on "${row.parent_task_name}": ${summaryParts.join(" · ")}`,
    );

    return json({
      due_date_applied: row.requested_due_date ?? undefined,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
