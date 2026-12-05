-- supabase/migrations/20261205000000_owner_only_profiles.sql
--
-- The public profile page is gone, so profiles and their photo / resume
-- files are now readable only by their owner. Before this, any signed-in
-- user could read every row and file straight through the API.
--
-- The app only ever reads the signed-in user's own row (dashboard,
-- reminder, matching), so nothing in it breaks.
--
-- Run once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to re-run.

drop policy if exists "student_public_profiles readable by signed-in users" on public.student_public_profiles;
drop policy if exists "student_public_profiles read own" on public.student_public_profiles;
create policy "student_public_profiles read own"
  on public.student_public_profiles for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "profile-files readable by signed-in users" on storage.objects;
drop policy if exists "profile-files read own folder" on storage.objects;
create policy "profile-files read own folder"
  on storage.objects for select to authenticated
  using (bucket_id = 'profile-files' and (storage.foldername(name))[1] = auth.uid()::text);
