-- Owner role, and storage-side upload limits (Karl, 8 Dec 2026).
--
-- 1. OWNER. The gym's owners (Daniel, Georgio) held the manager role, which
--    made them indistinguishable from the PT Manager. Owner gets exactly the
--    same access as the PT Manager: is_manager(), which every RLS policy
--    leans on, now accepts either role. What owners don't get is the PT
--    Manager's inbox: the automated emails already go to the single
--    PT_MANAGER_EMAIL address, never to everyone with the role, so nothing
--    in the database needs to change for that.
--
--    The new enum value is only ever compared as text below (role::text),
--    never as an app_role literal, so the whole file runs in one transaction
--    (Postgres refuses to USE a newly added enum value in the transaction
--    that added it; see 0013's header).
--
-- 2. STORAGE LIMITS. Document files now go straight from the browser to the
--    trainer-documents bucket instead of through a server action (which
--    refused anything over 1 MB and crashed the page). The app still checks
--    type and size first, but the bucket now enforces the same 10 MB and
--    PDF/JPG/PNG limits itself, so the browser path can't get round them.
--
-- Safe to re-run.

alter type app_role add value if not exists 'owner';

create or replace function is_manager()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role::text in ('manager', 'owner')
  );
$$;

alter table profiles drop constraint if exists trainer_role_needs_trainer_id;
alter table profiles add constraint trainer_role_needs_trainer_id check (
  role::text in ('manager', 'owner') or trainer_id is not null
);

update storage.buckets
   set file_size_limit = 10485760,
       allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png']
 where id = 'trainer-documents';
