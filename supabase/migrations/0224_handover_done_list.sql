-- 0224_handover_done_list.sql
-- Apply via mcp__cc-supabase__apply_migration (name: handover_done_list)
--
-- One list, read four times. The done-when checklist written at briefing is
-- what the doer ticks, what the hand-over gate holds the task to (an unticked
-- line bounces it, _shared/handover.ts), and — with this column — what the
-- client reads on the sign-off: "you asked for these, here they are".
--
-- done_list is the FROZEN copy of the task's ticked checklist lines at the
-- moment of hand-over, for the same reason proof is copied rather than linked
-- (0223): a ClickUp checklist can be edited after the client has signed, and
-- evidence that can change after a sign-off is not evidence (0142).
--
-- CLIENT-VISIBLE. Lines the team marked "Ours: …" (a QC step, anything the
-- client never asked for) are held to the same tick by the gate and are left
-- OUT of this column by the gate, so nothing here needs filtering on the way
-- to the client's page. Empty for rows a person drafted and for tasks that
-- had no checklist.

alter table client_approvals
  add column done_list text[] not null default '{}'::text[];

comment on column client_approvals.done_list is
  'CLIENT-VISIBLE. The task''s ticked checklist lines, frozen at hand-over by handover-signoffs. Lines marked "Ours:" are never copied here.';
