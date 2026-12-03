// supabase/functions/approve-staff-brief/index.ts
//
// Request:  POST { staff_brief_id: string, sprint_points?: number }
//           auto: true is the submit form self-approving; the allocation is
//           then worked out here and recorded against no approver.
//           sprint_points approves at a different estimate than was asked;
//           the ask stays on the row and the change is recorded beside it.
// Response: 200 { clickup_task_id, clickup_task_url }
//          | 400 { error } | 403 { error } | 502 { error }
//
// Approves a staff-authored brief and creates the corresponding ClickUp
// task on the requested list. Assigns to the submitter, sets sprint points,
// fills standard custom fields, posts a BRIEF:: audit comment. Idempotent:
// re-approving a brief that already has a clickup_task_id is a no-op success.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cors, json } from "../_shared/helpers.ts";
import { createServiceRoleClient, createUserClient } from "../_shared/supabase-client.ts";
import { approverKind } from "../_shared/extension-logic.ts";
import { getOperatorClickupToken } from "../_shared/clickup-token.ts";
import { addClickupChecklist, buildBriefComment, buildBriefTaskBody, PRIORITY_NORMAL } from "../_shared/clickup.ts";
import { renderDocLinks } from "../_shared/system-materialise.ts";
import { postChatMessage, mentionToken, approvalsChannel, CONVERTED_CLICK_CHANNEL_ID } from "../_shared/clickup-chat.ts";

import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

type StaffBrief = {
  id: string;
  submitter_id: string;
  client_id: string;
  clickup_list_id: string;
  clickup_list_name: string;
  task_name: string;
  sprint_points: number;
  is_internal: boolean;
  goal: string;
  success_criteria: string;
  measurable_outcome: string;
  status: string;
  system_id: string | null;
  project_id: string | null;
  clickup_task_id: string | null;
  clickup_task_url: string | null;
};

type Member = {
  id: string;
  full_name: string;
  email: string | null;
  clickup_user_id: number | null;
  role: string;
};

const fmtHours = (pts: number) => `${Number(pts) / 4}h`;

type Client = { id: string; name: string; clickup_client_name: string | null; clickup_chat_channel_id: string | null };

type Allocation = { billing: "retainer" | "adhoc" | "internal"; project_id: string | null };

/**
 * Where a self-approved brief books to, since nobody is there to say.
 * Our own client is internal; then the list's Books-to setting (0171); then
 * the last choice a person made for this client and list; then adhoc.
 * Backtested on 151 approvals from 2026-09-15: agreed with the human on ~85%.
 * Self-approved briefs (approved_by null) never count as precedent, so one
 * wrong guess cannot repeat itself. Throws on a failed lookup: the brief then
 * stays pending for a person rather than being billed on a guess.
 */
async function guessAllocation(sb: SupabaseClient, brief: StaffBrief): Promise<Allocation> {
  const live = async (id: string | null | undefined) => {
    if (!id) return null;
    const { data, error } = await sb.from("projects").select("id")
      .eq("id", id).eq("client_id", brief.client_id).eq("status", "in_progress").maybeSingle();
    if (error) throw new Error(error.message);
    return (data as { id: string } | null)?.id ?? null;
  };

  const { data: cli, error: cliErr } = await sb.from("clients")
    .select("is_internal").eq("id", brief.client_id).single();
  if (cliErr) throw new Error(cliErr.message);
  if ((cli as { is_internal: boolean }).is_internal) return { billing: "internal", project_id: null };

  const { data: list, error: listErr } = await sb.from("client_lists").select("default_project_id")
    .eq("client_id", brief.client_id).eq("clickup_list_id", brief.clickup_list_id)
    .not("default_project_id", "is", null).limit(1).maybeSingle();
  if (listErr) throw new Error(listErr.message);
  const byList = await live((list as { default_project_id: string } | null)?.default_project_id);
  if (byList) return { billing: "retainer", project_id: byList };

  const { data: last, error: lastErr } = await sb.from("staff_briefs").select("clickup_task_id")
    .eq("client_id", brief.client_id).eq("clickup_list_id", brief.clickup_list_id)
    .eq("status", "approved").eq("is_internal", false).not("approved_by", "is", null)
    .not("clickup_task_id", "is", null)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (lastErr) throw new Error(lastErr.message);
  if (last) {
    // Read off the mirror, so a later correction there is what gets followed.
    const { data: mirror, error: mirrorErr } = await sb.from("briefs")
      .select("billing_type, parent_project_id")
      .eq("clickup_task_id", (last as { clickup_task_id: string }).clickup_task_id).limit(1).maybeSingle();
    if (mirrorErr) throw new Error(mirrorErr.message);
    const m = mirror as { billing_type: string | null; parent_project_id: string | null } | null;
    const project = await live(m?.parent_project_id);
    if (project) return { billing: "retainer", project_id: project };
    if (m?.billing_type === "internal") return { billing: "internal", project_id: null };
  }
  return { billing: "adhoc", project_id: null };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors() });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  try {
    const { staff_brief_id, project_id, billing, sprint_points: override, auto } = (await req.json()) as {
      staff_brief_id?: string;
      project_id?: string | null;
      billing?: "retainer" | "adhoc" | "internal";
      sprint_points?: number;
      auto?: boolean;
    };
    if (!staff_brief_id) return json({ error: "staff_brief_id required" }, 400);
    if (override !== undefined && !(Number.isFinite(override) && override > 0)) {
      return json({ error: "sprint_points must be a positive number" }, 400);
    }

    const supabase = createUserClient(req);
    const { token: clickupPat, via } = await getOperatorClickupToken(req);
    if (!clickupPat) return json({ error: "CLICKUP_PAT secret not set" }, 500);

    // Admin or owner, or the submitter while AUTO_APPROVE_REQUESTS is on.
    const { data: caller } = await supabase
      .from("team_members")
      .select("id, role, email")
      .eq("email", (await supabase.auth.getUser()).data.user?.email ?? "")
      .maybeSingle();
    const callerRole = (caller as { role?: string } | null)?.role;
    if (!callerRole) return json({ error: "No team_members row for caller" }, 403);
    const callerId = (caller as { id: string }).id;

    const { data: briefRaw, error: briefErr } = await supabase
      .from("staff_briefs")
      .select("*")
      .eq("id", staff_brief_id)
      .single();
    if (briefErr || !briefRaw) return json({ error: briefErr?.message ?? "Not found" }, 404);
    const brief = briefRaw as unknown as StaffBrief;
    const kind = approverKind(brief.submitter_id, { id: callerId, role: callerRole });
    if (!kind) return json({ error: "Forbidden — admin or owner role required" }, 403);
    // `auto` is the submit form asking; a manager submitting their own brief
    // goes the same way. The switch being off refuses it for everyone.
    if (auto && !approverKind(brief.submitter_id, { id: callerId, role: "staff" })) {
      return json({ error: "Awaiting approval" }, 403);
    }
    const self = kind === "self" || auto === true;
    if (self && (override !== undefined || project_id || billing)) {
      return json({ error: "Only an admin or owner can change the time or allocation" }, 403);
    }
    // Staff have no UPDATE policy on staff_briefs, so a self-approval writes
    // as the service role, past the gate above.
    const writer = self ? createServiceRoleClient() : supabase;
    const approverId = self ? null : callerId;
    // Every downstream reader (ClickUp, the audit comment, the chat ping, the
    // briefs mirror /retainers counts) takes the approved figure, so ClickUp
    // and Conductor cannot disagree about the same task.
    const points = override ?? brief.sprint_points;
    const changed = Number(points) !== Number(brief.sprint_points);

    // Idempotency
    if (brief.status === "approved" && brief.clickup_task_id) {
      return json({
        clickup_task_id: brief.clickup_task_id,
        clickup_task_url: brief.clickup_task_url,
        already_approved: true,
      });
    }
    if (brief.status === "rejected") {
      return json({ error: "Brief was already rejected" }, 400);
    }
    if (brief.status === "changes_requested") {
      return json({ error: "Brief is back with the submitter for changes" }, 400);
    }

    // Allocation is enforced here rather than on the staff form: the submitter
    // is rarely the person who knows whether this is retainer work or something
    // to invoice.
    //
    // Work has three honest destinations, not one. Requiring a retainer meant a
    // client with none — an internal one, or a client whose extra work is
    // deliberately billed ad hoc — had briefs that could never be approved.
    const guess = self && !brief.is_internal ? await guessAllocation(writer, brief) : null;
    const allocatedProjectId = guess ? guess.project_id : project_id ?? brief.project_id ?? null;
    const destination = guess?.billing ?? billing ??
      (brief.is_internal ? "internal" : allocatedProjectId ? "retainer" : null);
    if (!destination) {
      return json({
        error: "Say where this belongs — a retainer, adhoc to invoice, or internal.",
      }, 400);
    }
    if (destination === "retainer" && !allocatedProjectId) {
      return json({ error: "Pick the retainer this is delivered against." }, 400);
    }
    // Only retainer work carries a project; the other two are deliberately
    // unattached, which is what makes them visible as off-retainer work.
    const projectForBrief = destination === "retainer" ? allocatedProjectId : null;
    // internal is billed to nobody, but adhoc is what the invoice run reads.
    // Was computed inline on the mirror insert below, which meant the ClickUp
    // task name could not see it; the "[Ad Hoc] " tag needs it, so it is
    // derived once here and both the task and the brief row read the same
    // value.
    const billingType = destination === "retainer"
      ? "retainer"
      : destination === "internal"
        ? "internal"
        : "adhoc";

    const { data: submitter, error: subErr } = await supabase
      .from("team_members")
      .select("id, full_name, email, clickup_user_id, role")
      .eq("id", brief.submitter_id)
      .single();
    if (subErr || !submitter) return json({ error: "Submitter not found" }, 400);
    const member = submitter as unknown as Member;

    const { data: client, error: clientErr } = await supabase
      .from("clients")
      .select("id, name, clickup_client_name, clickup_chat_channel_id")
      .eq("id", brief.client_id)
      .single();
    if (clientErr || !client) return json({ error: "Client not found" }, 400);
    const cli = client as Client;

    const CU = {
      headers: { Authorization: clickupPat, "Content-Type": "application/json" },
    };

    // Load custom field defs for the list.
    const fieldsRes = await fetch(
      `https://api.clickup.com/api/v2/list/${brief.clickup_list_id}/field`,
      CU,
    );
    if (!fieldsRes.ok) {
      return json({ error: `ClickUp fields ${fieldsRes.status}: ${await fieldsRes.text()}` }, 502);
    }
    const fieldsBody = (await fieldsRes.json()) as {
      fields?: Array<{ id: string; name: string; type: string }>;
    };
    const cuFields = fieldsBody.fields ?? [];

    const dateOfEngagement = new Date().toISOString().slice(0, 10);
    const engagementType = brief.is_internal ? "Task" : "Project";
    const workStream = brief.clickup_list_name;

    // The chosen system's reference documents (0129), so the person doing the
    // work opens them from the ClickUp task. Any kind qualifies — this is the
    // one push path a kind='process' system can reach, since WorkflowSelect
    // offers anything with steps and a process's blocks all materialise as
    // 'none' (so the checklist below comes out empty but the task still ships).
    // Best-effort: a brief must not fail to approve because a doc list didn't
    // load.
    let docLinks: string[] = [];
    if (brief.system_id) {
      const { data: sys, error: sysErr } = await supabase
        .from("system_definitions")
        .select("doc_links")
        .eq("id", brief.system_id)
        .maybeSingle();
      if (sysErr) {
        console.error(`[approve-staff-brief] doc_links lookup failed for system ${brief.system_id}: ${sysErr.message}`);
      } else {
        docLinks = ((sys as { doc_links: string[] | null } | null)?.doc_links) ?? [];
      }
    }
    const docsSection = renderDocLinks(docLinks);

    // Compose description: the three answers with success first (it is the
    // line the assignee needs and it got lost lower down), the reference
    // docs, then an audit footer. No title heading: ClickUp shows the name.
    const description =
      `**What success looks like**\n${brief.success_criteria}\n\n` +
      `**Goal**\n${brief.goal}\n\n` +
      `**Measurable outcome**\n${brief.measurable_outcome}\n\n` +
      (docsSection ? `${docsSection}\n\n` : "") +
      `---\n` +
      `_Phase 1 staff brief · submitted by ${member.full_name} · approved on ${dateOfEngagement}_`;

    // Compose the ClickUp create body (name, description, time_estimate,
    // custom_fields, optional assignees). Omits `status` — client spaces use
    // custom status sets, so hardcoding "to do" fails with CRTSK_001.
    const taskBody = buildBriefTaskBody(cuFields, {
      name: brief.task_name,
      description,
      clientName: cli.clickup_client_name ?? cli.name,
      workStream,
      engagementType,
      sprintPoints: points,
      dateOfEngagement,
      assigneeClickupId: member.clickup_user_id,
      billingType,
      dueDateMs: null,
      priority: PRIORITY_NORMAL,
    });

    const taskUrl = `https://api.clickup.com/api/v2/list/${brief.clickup_list_id}/task`;
    let createRes = await fetch(taskUrl, { ...CU, method: "POST", body: JSON.stringify(taskBody) });
    // ClickUp rejects some sprint-point values on create (too large, or not on
    // the list's configured point scale — e.g. a fractional 7.5). Retry once
    // without `points` rather than fail the task (time_estimate still carries
    // the effort). See project note on the ClickUp points cap.
    if (!createRes.ok && "points" in taskBody) {
      const errText = await createRes.text();
      console.warn(`[approve-staff-brief] create failed with points (${createRes.status}: ${errText}); retrying without points`);
      const { points: _dropped, ...noPoints } = taskBody;
      createRes = await fetch(taskUrl, { ...CU, method: "POST", body: JSON.stringify(noPoints) });
    }
    if (!createRes.ok) {
      return json({ error: `ClickUp create ${createRes.status}: ${await createRes.text()}` }, 502);
    }
    const created = (await createRes.json()) as { id: string; url: string };

    // Workflow checklist: the chosen system's top-level process steps, in
    // order. Resolved now rather than at submit time so steps edited in
    // /systems while the brief waited still land on the task. Best-effort —
    // the task already exists, so a checklist failure must not fail approval.
    // ponytail: top-level steps only, flat; nest sub-steps if any get authored.
    if (brief.system_id) {
      try {
        const { data: steps, error: stepsErr } = await supabase
          .from("process_steps")
          .select("title")
          .eq("system_id", brief.system_id)
          .is("parent_id", null)
          .neq("materialise_as", "none") // decision nodes etc. never materialise
          .order("ordinal");
        if (stepsErr) throw new Error(stepsErr.message);
        await addClickupChecklist(
          clickupPat,
          created.id,
          ((steps ?? []) as { title: string }[]).map((s) => s.title),
          member.clickup_user_id,
        );
      } catch (checklistEx) {
        console.error(
          `[approve-staff-brief] checklist failed for task ${created.id} (system ${brief.system_id}): ${checklistEx instanceof Error ? checklistEx.message : String(checklistEx)}`,
        );
      }
    }

    // Audit comment so /brief skill conventions stay consistent.
    const comment = buildBriefComment({
      client_name: cli.name,
      engagement_type: engagementType,
      work_stream: workStream,
      sprint_points: points,
      date_of_engagement: dateOfEngagement,
      source_quote_id: `staff_brief:${brief.id}`,
    });
    await fetch(`https://api.clickup.com/api/v2/task/${created.id}/comment`, {
      ...CU,
      method: "POST",
      body: JSON.stringify({ comment_text: comment, notify_all: false }),
    });

    // Confirm to the submitter in chat that their brief went through — same
    // client-channel routing as every other notify function (fallback to
    // Converted Click if the client has no channel mapped).
    const chatChannelId = approvalsChannel(cli.clickup_chat_channel_id ?? CONVERTED_CLICK_CHANNEL_ID);
    const mention = mentionToken({ clickupUserId: member.clickup_user_id, name: member.full_name });
    await postChatMessage(
      clickupPat,
      chatChannelId,
      changed
        ? `✅ ${mention} your brief was approved at ${fmtHours(points)}. You asked for ${fmtHours(brief.sprint_points)}. "${brief.task_name}" · ${points}pt · ${created.url}`
        : `✅ ${mention} your brief was approved: "${brief.task_name}" · ${points}pt · ${created.url}`,
    );

    // Persist outcome.
    const { error: updateErr } = await writer
      .from("staff_briefs")
      .update({
        status: "approved",
        approved_by: approverId,
        approved_at: new Date().toISOString(),
        clickup_task_id: created.id,
        clickup_task_url: created.url,
        project_id: projectForBrief,
        approved_points: changed ? points : null,
      })
      .eq("id", brief.id);
    if (updateErr) {
      return json({
        error: `ClickUp task ${created.id} created but DB update failed: ${updateErr.message}`,
        clickup_task_id: created.id,
        clickup_task_url: created.url,
      }, 500);
    }

    // A staff brief that only exists in ClickUp is invisible to every report
    // Conductor draws. Mirroring it into briefs is what puts it on the
    // allocation view, and sync-clickup-actuals then tracks its closure and
    // actual points automatically, exactly as for a normal brief.
    const { error: mirrorErr } = await supabase.from("briefs").insert({
      client_id: brief.client_id,
      parent_project_id: projectForBrief,
      source: "manual",
      status: "briefed",
      raw_subject: brief.task_name,
      raw_body: brief.goal,
      original_points: points,
      // Derived above, beside `destination` — the ClickUp task name reads the
      // same value. (It was once `destination === "retainer" ? "retainer" :
      // "adhoc"`, which filed every internal staff brief as adhoc because the
      // check constraint had no third value. 0165 added one.)
      billing_type: billingType,
      clickup_task_id: created.id,
      // The ClickUp task above is assigned to the submitter; the mirror was not,
      // so every staff brief read as "Unassigned" on the capacity page.
      assignee_id: brief.submitter_id,
    });
    if (mirrorErr) {
      // Loud, not silent: a failed mirror means the work is in ClickUp and in no
      // report, which is the exact problem this insert exists to prevent.
      console.error(`[staff-brief] mirror into briefs FAILED for ${brief.id}: ${mirrorErr.message}`);
      return json({
        clickup_task_id: created.id,
        clickup_task_url: created.url,
        via,
        warning: `Task created, but it could not be recorded against the retainer: ${mirrorErr.message}`,
      });
    }

    return json({ clickup_task_id: created.id, clickup_task_url: created.url, via });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
