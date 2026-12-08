-- Compliance checklist (Karl, 8 Dec 2026).
--
-- 1. REQUIRED DOCUMENTS. Until now the portal only knew what had been
--    uploaded, so a trainer with no insurance on file still read "All
--    current". Each document type now says who must have one:
--      nobody   - optional, shown only once something is uploaded
--      pts      - every active PT (not staff on the development pathway)
--      everyone - every active PT and staff member
--    A missing required document counts as "Action needed".
--
-- 2. FIRST AID AND CPR SEPARATE. They usually arrive on one certificate but
--    expire on different cycles, so they are now two types. The existing
--    "CPR / First Aid" type becomes CPR, keeping its id and every document
--    already filed against it: the expiry dates on those are the earlier,
--    CPR, dates. First Aid is new.
--
--    One certificate covering both is filed as two rows sharing one stored
--    file (same file_path), each with its own expiry. The app only deletes
--    the stored file when the last row using it goes.
--
-- 3. TRAINERS CAN FIX THEIR OWN PENDING UPLOADS. A wrong expiry date or type
--    no longer means delete and re-upload. Only while pending: once the PT
--    Manager has verified or rejected it, it is theirs to change.
--
-- 4. WEEKLY "MISSING DOCUMENTS" EMAILS. Off until the PT Manager switches
--    them on (compliance_settings), so trainers aren't told they're missing a
--    contract before the PT Manager has loaded the ones already on file.
--    compliance_missing_reminders logs each send so a re-run never doubles.
--
-- Safe to re-run.

-- 1. Required -----------------------------------------------------------------

alter table document_types
  add column if not exists required_for text not null default 'nobody';

alter table document_types drop constraint if exists document_types_required_for_check;
alter table document_types add constraint document_types_required_for_check
  check (required_for in ('nobody', 'pts', 'everyone'));

comment on column document_types.required_for is
  'Who must have a current one: nobody (optional), pts (active PTs), everyone (active PTs and staff).';

-- 2. First Aid and CPR ----------------------------------------------------------

update document_types
   set key = 'cpr', label = 'CPR'
 where key = 'cpr_first_aid';

insert into document_types (key, label, expiry_rule, sort_order, is_custom)
values ('first_aid', 'First Aid', 'required', 22, false)
on conflict (key) do nothing;

update document_types set sort_order = 24 where key = 'cpr' and sort_order = 20;

-- The standard set, as Karl asked. The PT Manager can change any of these on
-- the Manage document types page.
update document_types set required_for = 'pts'
 where key = 'contract' and required_for = 'nobody';
update document_types set required_for = 'everyone'
 where key in ('qualification', 'first_aid', 'cpr', 'insurance') and required_for = 'nobody';

create index if not exists trainer_documents_file_path_idx on trainer_documents (file_path);

-- 3. Trainers edit their own pending uploads ------------------------------------

drop policy if exists trainer_documents_update_own_pending on trainer_documents;
create policy trainer_documents_update_own_pending on trainer_documents
  for update to authenticated
  using (trainer_id = my_trainer_id() and status = 'pending')
  with check (
    trainer_id = my_trainer_id()
    and status = 'pending'
    and verified_by is null
    and file_path like my_trainer_id()::text || '/%'
  );

-- 4. Missing-document emails ----------------------------------------------------

create table if not exists compliance_settings (
  id boolean primary key default true check (id),
  missing_reminders_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id)
);

insert into compliance_settings (id) values (true) on conflict (id) do nothing;

alter table compliance_settings enable row level security;
revoke all on compliance_settings from anon;

drop policy if exists compliance_settings_select on compliance_settings;
create policy compliance_settings_select on compliance_settings
  for select to authenticated using (true);

drop policy if exists compliance_settings_write_manager on compliance_settings;
create policy compliance_settings_write_manager on compliance_settings
  for all to authenticated using (is_manager()) with check (is_manager());

create table if not exists compliance_missing_reminders (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references trainers (id) on delete cascade,
  sent_on date not null,
  created_at timestamptz not null default now(),
  unique (trainer_id, sent_on)
);

-- Written only by the service-role cron. Managers may read the log.
alter table compliance_missing_reminders enable row level security;
revoke all on compliance_missing_reminders from anon;

drop policy if exists compliance_missing_reminders_select_manager on compliance_missing_reminders;
create policy compliance_missing_reminders_select_manager on compliance_missing_reminders
  for select to authenticated using (is_manager());
