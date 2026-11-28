// supabase/functions/close-handover/index.ts
//
// Request:  POST { approval_id: string, title?: string }
// Response: 200 { ok: true, task_closed: boolean }
//
// The sign-off email is optional. A finished hand-over in the Ready-to-send
// queue can be closed by one of us instead of being sent to the client: most
// jobs are small, and the client has already been told in their own email
// thread. This is that second button.
//
//   1. The parked row settles as approved, stamped with the staff member's
//      name "(Converted Click)" and the frozen title/ask (0142), exactly as a
//      staff override in ActivityPanel does. Nobody reads it as the client's
//      approval, because the name on it is ours.
//   2. A status row goes on its timeline.
//   3. The ClickUp task moves to its list's closed status, which is what locks
//      its time into the retainer. That needs the PAT, which is why this is a
//      function and not a hook.
//
// Nothing is emailed and no review link is minted.
//
// The database writes run as the signed-in person (RLS applies); only a live
// team member gets in, and the shared team@ login is refused because there is
// nobody to put on the record. Deploy with --no-verify-jwt (see config.toml).

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cors, json } from "../_shared/helpers.ts";
import { createServiceRoleClient, createUserClient } from "../_shared/supabase-client.ts";
import { closeHandoverLoop } from "../_shared/handover-close.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors() });
  try {
    const body = (await req.json().catch(() => ({}))) as { approval_id?: string; title?: string };
    const approvalId = body.approval_id?.trim();
    if (!approvalId) return json({ error: "approval_id is required" }, 400);

    const sb = createUserClient(req);
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: who, error: whoErr } = await sb.auth.getUser(token);
    if (whoErr || !who.user) return json({ error: "Sign in to Conductor again." }, 401);
    const { data: members } = await sb
      .from("team_members")
      .select("id, full_name")
      .eq("auth_user_id", who.user.id)
      .is("archived_at", null)
      .limit(1);
    const member = members?.[0] as { id: string; full_name: string | null } | undefined;
    if (!member) {
      return json({
        error: "Sign in with your own account to close this. The shared team@ login has nobody to put on the record.",
      }, 403);
    }
    const name = `${member.full_name ?? "Someone"} (Converted Click)`;

    const { data: row, error: readErr } = await sb
      .from("client_approvals")
      .select("id, client_id, client_title, ask, state, handed_over_at")
      .eq("id", approvalId)
      .maybeSingle();
    if (readErr) return json({ error: readErr.message }, 500);
    const item = row as
      | { id: string; client_id: string; client_title: string; ask: string; state: string; handed_over_at: string | null }
      | null;
    if (!item || !item.handed_over_at) return json({ error: "That is not a hand-over." }, 404);
    if (item.state !== "parked") return json({ error: "Someone already sent or closed this one." }, 409);

    const title = body.title?.trim() || item.client_title;
    // Guarded on state so a double-click, or a Send racing this, cannot settle
    // something that has already gone to the client.
    const { data: moved, error: moveErr } = await sb
      .from("client_approvals")
      .update({
        client_title: title,
        state: "approved",
        decided_at: new Date().toISOString(),
        decided_by_name: name,
        decided_title: title,
        decided_ask: item.ask,
      })
      .eq("id", approvalId)
      .eq("state", "parked")
      .select("id");
    if (moveErr) return json({ error: moveErr.message }, 500);
    if (!moved?.length) return json({ error: "Someone already sent or closed this one." }, 409);

    // After the update, never before: a timeline claiming a move that did not
    // happen is worse than a move with no entry.
    await sb.from("client_activity").insert({
      client_id: item.client_id,
      approval_id: approvalId,
      kind: "status",
      from_state: "parked",
      to_state: "approved",
      body: "Closed without a client sign-off",
      author_name: member.full_name ?? "Converted Click",
      created_by: member.id,
    });

    const taskClosed = await closeHandoverLoop(createServiceRoleClient(), approvalId, "closed_by_us", name, "");
    return json({ ok: true, task_closed: taskClosed });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
