-- 0225_signoff_proof_team_only.sql
-- Apply via the Supabase CLI (supabase db push) from the repo folder.
--
-- The hand-over proof bucket (0223) is every client's delivered work in one
-- place: screenshots, drafts, files a client has not approved yet. Its read
-- policy let ANY signed-in Supabase account list and download all of it.
-- Staff read the proof in the sign-off preview with their own session, and
-- clients only ever get one-hour signed URLs minted by client-review on the
-- service role, so nobody outside the team needs this policy at all.
--
-- current_team_member_role() is the role helper the other staff policies use:
-- a team_members row, or the shared team@ login (0061). An account with
-- neither now reads nothing from this bucket.

drop policy if exists signoff_proof_staff_read on storage.objects;
create policy signoff_proof_staff_read on storage.objects
  for select to authenticated
  using (bucket_id = 'signoff-proof' and public.current_team_member_role() is not null);
