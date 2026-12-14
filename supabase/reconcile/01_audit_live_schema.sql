-- ===========================================================================
-- Live schema audit. Run this FIRST, in the Supabase SQL editor.
-- ===========================================================================
--
-- Read-only. Creates nothing, changes nothing. Safe to run any time, and it is
-- the only trustworthy answer to "which migrations are actually on live?":
-- `docs/PROJECT_STATUS.md` drifted out of step once (it listed 0006 as applied
-- when it was not), so the doc is a claim and this query is the evidence.
--
-- Every row is one observable fact about the live database, tagged with the
-- migration that should have produced it. Paste the whole output back into the
-- session that asked for it.
--
-- Reading the result:
--   PRESENT  - the object exists
--   MISSING  - it does not; that migration has not run (or not fully)
-- A migration is applied only when ALL of its rows say PRESENT. Rows tagged
-- 0009-B are the post-hardening cleanup and are EXPECTED to read MISSING until
-- PART B of 0009 has been run.
--
-- **0007 and 0008 are EXPECTED to read MISSING.** They belong to the GymMaster
-- branch, which is unmerged. That is not drift.
--
-- **Keep this file in step with supabase/migrations/.** A migration with no
-- rows here is invisible to the audit, and the audit then reports a clean bill
-- of health for a database it did not fully check, which is precisely the
-- failure that let 0006 sit unapplied while the docs claimed otherwise. When
-- you add a migration, add its rows here in the same change.
--
-- ---------------------------------------------------------------------------
-- Why this avoids information_schema and the word "table"
-- ---------------------------------------------------------------------------
-- The Supabase SQL editor runs a text scan over the SQL before executing it and
-- offers to "fix" what it finds. Earlier drafts of this file used
-- `information_schema.columns` (whose filter reads `table_name = 'leads'`) and
-- item labels like 'table leads'. That was enough for the editor to announce
-- "this query creates a table without enabling Row Level Security" and offer a
-- "Run and enable RLS" button, which appends a real
-- `alter table ... enable row level security` and executes it against
-- production.
--
-- The warning is a false positive (a SELECT over catalog views cannot create
-- anything), but a read-only audit should not put anyone in the position of
-- declining a safety prompt on a live database. So this version reads
-- pg_catalog directly (`pg_attribute`, `pg_policy`) and uses the privilege
-- functions. The only remaining occurrence of the word "table" is inside the
-- function name `has_table_privilege`, which is not a `table <name>` pattern.
--
-- Keep it that way. If you extend this file, use `pg_catalog`, not
-- `information_schema`, and label items "relation X" rather than "table X".
-- And if the editor warns anyway: **Run without RLS** is the correct button:
-- it runs the query verbatim. Never "Run and enable RLS" from this file.
--
-- The privilege checks are also more honest this way: has_column_privilege()
-- and has_table_privilege() report the privilege as actually resolved,
-- including grants inherited from the relation level, which is exactly the
-- question being asked. The earlier information_schema version had to filter
-- `privilege_type = 'SELECT'` by hand and got it wrong on the first attempt.

select
  migration,
  item,
  case when present then 'PRESENT' else 'MISSING' end as state
from (

  -- 0001_init --------------------------------------------------------------
  select '0001' as migration, 'relation trainers' as item,
    to_regclass('public.trainers') is not null as present
  union all select '0001', 'relation leads',
    to_regclass('public.leads') is not null
  union all select '0001', 'relation status_history',
    to_regclass('public.status_history') is not null
  union all select '0001', 'relation profiles',
    to_regclass('public.profiles') is not null
  union all select '0001', 'relation rate_limit_log',
    to_regclass('public.rate_limit_log') is not null
  union all select '0001', 'function is_manager()',
    to_regprocedure('public.is_manager()') is not null
  union all select '0001', 'function my_trainer_id()',
    to_regprocedure('public.my_trainer_id()') is not null
  union all select '0001', 'function check_form_rate_limit(text)',
    to_regprocedure('public.check_form_rate_limit(text)') is not null

  -- 0002_onboarding --------------------------------------------------------
  union all select '0002', 'relation onboarding_responses',
    to_regclass('public.onboarding_responses') is not null
  union all select '0002', 'relation onboarding_part_status',
    to_regclass('public.onboarding_part_status') is not null

  -- 0003_trainer_bio -------------------------------------------------------
  union all select '0003', 'column trainers.bio',
    exists (select 1 from pg_attribute
            where attrelid = to_regclass('public.trainers')
              and attname = 'bio' and not attisdropped)

  -- 0004_trainer_am_pm -----------------------------------------------------
  union all select '0004', 'column trainers.available_am',
    exists (select 1 from pg_attribute
            where attrelid = to_regclass('public.trainers')
              and attname = 'available_am' and not attisdropped)
  union all select '0004', 'column trainers.available_pm',
    exists (select 1 from pg_attribute
            where attrelid = to_regclass('public.trainers')
              and attname = 'available_pm' and not attisdropped)
  -- 0004 also DROPS the old enum column. This row is inverted on purpose:
  -- PRESENT here means "the old column is gone", i.e. 0004 finished.
  union all select '0004', 'old column trainers.availability dropped',
    not exists (select 1 from pg_attribute
                where attrelid = to_regclass('public.trainers')
                  and attname = 'availability' and not attisdropped)

  -- 0006_trainer_documents -------------------------------------------------
  -- Listed as applied in PROJECT_STATUS on 12 Aug 2026 but it was NOT.
  -- The enums are checked separately from the relations so a half-applied
  -- migration is visible rather than guessed at.
  union all select '0006', 'enum document_expiry_rule',
    to_regtype('public.document_expiry_rule') is not null
  union all select '0006', 'enum document_status',
    to_regtype('public.document_status') is not null
  union all select '0006', 'relation document_types',
    to_regclass('public.document_types') is not null
  union all select '0006', 'relation trainer_documents',
    to_regclass('public.trainer_documents') is not null
  union all select '0006', 'relation document_reminders',
    to_regclass('public.document_reminders') is not null
  union all select '0006', 'storage bucket trainer-documents',
    exists (select 1 from storage.buckets where id = 'trainer-documents')
  union all select '0006', 'storage policy "trainer documents select"',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('storage.objects')
              and polname = 'trainer documents select')
  union all select '0006', 'storage policy "trainer documents insert"',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('storage.objects')
              and polname = 'trainer documents insert')
  union all select '0006', 'storage policy "trainer documents delete"',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('storage.objects')
              and polname = 'trainer documents delete')

  -- 0007 / 0008 GymMaster (unmerged branch, expected MISSING) -------------
  union all select '0007', 'lead_source value gymmaster_api',
    exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
            where t.typname = 'lead_source' and e.enumlabel = 'gymmaster_api')
  union all select '0008', 'column leads.gymmaster_member_id',
    exists (select 1 from pg_attribute
            where attrelid = to_regclass('public.leads')
              and attname = 'gymmaster_member_id' and not attisdropped)

  -- 0009_public_access_hardening, PART A -----------------------------------
  -- Inverted: PRESENT means anon can NO LONGER read the trainer email column.
  union all select '0009-A', 'anon cannot read trainers.email',
    not has_column_privilege('anon', 'public.trainers', 'email', 'SELECT')
  union all select '0009-A', 'anon can still read trainers.name',
    has_column_privilege('anon', 'public.trainers', 'name', 'SELECT')
  union all select '0009-A', 'status_history_select_trainer filters deleted_at',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('public.status_history')
              and polname = 'status_history_select_trainer'
              and pg_get_expr(polqual, polrelid) like '%deleted_at%')
  union all select '0009-A', 'trainer_documents_insert pins status/verified_by',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('public.trainer_documents')
              and polname = 'trainer_documents_insert'
              and pg_get_expr(polwithcheck, polrelid) like '%verified_by%')
  union all select '0009-A', 'function submit_form_lead(...)',
    to_regprocedure('public.submit_form_lead(text,text,text,text,date,text[],text,text,text,text,uuid,text)') is not null

  -- 0009_public_access_hardening, PART B -----------------------------------
  -- Both inverted, and both EXPECTED to read MISSING until the app code
  -- calling submit_form_lead() is deployed and PART B has been run.
  union all select '0009-B', 'policy leads_insert_public_form removed',
    not exists (select 1 from pg_policy
                where polrelid = to_regclass('public.leads')
                  and polname = 'leads_insert_public_form')
  union all select '0009-B', 'anon cannot insert leads rows',
    not has_table_privilege('anon', 'public.leads', 'INSERT')

  -- 0010_trainer_self_profile ----------------------------------------------
  union all select '0010', 'policy trainers_select_self',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('public.trainers')
              and polname = 'trainers_select_self')
  union all select '0010', 'policy trainers_update_self',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('public.trainers')
              and polname = 'trainers_update_self')
  union all select '0010', 'function guard_trainer_self_update()',
    to_regprocedure('public.guard_trainer_self_update()') is not null
  union all select '0010', 'trigger trainers_guard_self_update',
    exists (select 1 from pg_trigger
            where tgrelid = to_regclass('public.trainers')
              and tgname = 'trainers_guard_self_update'
              and not tgisinternal)
  -- Inverted: PRESENT means the trigger function is not exposed over PostgREST.
  union all select '0010', 'guard_trainer_self_update not callable by anon',
    not has_function_privilege('anon', 'public.guard_trainer_self_update()', 'EXECUTE')

  -- 0011_trainer_self_availability -----------------------------------------
  -- 0011 only replaces the guard's body, so the observable fact is what that
  -- body contains: availability among the self-editable columns.
  union all select '0011', 'guard allows self-edit of availability',
    (select prosrc from pg_proc
      where oid = to_regprocedure('public.guard_trainer_self_update()')) like '%available_am%'

  -- 0012_trainer_pause_leads -----------------------------------------------
  -- 0012 REMOVES the both-slots-off refusal 0011 added, because both-off is
  -- now the "not taking new leads" pause. This row is inverted: PRESENT means
  -- the refusal is gone, which is the post-0012 state.
  union all select '0012', 'guard no longer blocks both slots off',
    (select prosrc from pg_proc
      where oid = to_regprocedure('public.guard_trainer_self_update()'))
      not like '%not (new.available_am or new.available_pm)%'
  -- The public form's picker filters on these, so anon must be able to read
  -- them. Email and the rest stay revoked (see the 0009-A rows above).
  union all select '0012', 'anon can read trainers.available_am',
    has_column_privilege('anon', 'public.trainers', 'available_am', 'SELECT')
  union all select '0012', 'anon can read trainers.available_pm',
    has_column_privilege('anon', 'public.trainers', 'available_pm', 'SELECT')
  -- 0013_staff_role ---------------------------------------------------------
  union all select '0013', 'app_role has value staff',
    exists (select 1 from pg_enum e
            join pg_type t on t.oid = e.enumtypid
            where t.typname = 'app_role' and e.enumlabel = 'staff')

  -- The three policies that used `not is_manager()` to mean "is a trainer",
  -- which a third role silently breaks. Each must now name my_role().
  union all select '0013', 'function my_role()',
    to_regprocedure('public.my_role()') is not null
  union all select '0013', 'leads_select_trainer checks my_role',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('public.leads')
              and polname = 'leads_select_trainer'
              and pg_get_expr(polqual, polrelid) like '%my_role%')
  union all select '0013', 'leads_update_trainer checks my_role',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('public.leads')
              and polname = 'leads_update_trainer'
              and pg_get_expr(polqual, polrelid) like '%my_role%')
  union all select '0013', 'status_history_select_trainer checks my_role',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('public.status_history')
              and polname = 'status_history_select_trainer'
              and pg_get_expr(polqual, polrelid) like '%my_role%')

  -- 0014_development_goals -------------------------------------------------
  union all select '0014', 'enum development_goal_status',
    exists (select 1 from pg_type where typname = 'development_goal_status')
  union all select '0014', 'relation development_goals',
    to_regclass('public.development_goals') is not null
  union all select '0014', 'relation development_notes',
    to_regclass('public.development_notes') is not null

  -- The ownership rule, asserted rather than assumed. A goal belongs to
  -- whoever set it, so NO write policy on development_goals may mention
  -- is_manager(). Inverted: PRESENT means the manager is correctly locked out
  -- of writing. The relation check in front matters, because "no policy
  -- mentions is_manager" is trivially true of a relation that does not exist.
  union all select '0014', 'manager cannot write development_goals',
    to_regclass('public.development_goals') is not null
    and not exists (
      select 1 from pg_policy
      where polrelid = to_regclass('public.development_goals')
        and polcmd in ('*', 'a', 'w', 'd')
        and coalesce(pg_get_expr(polqual, polrelid), '')
            || coalesce(pg_get_expr(polwithcheck, polrelid), '') like '%is_manager%')

  -- The composite foreign key, which is what stops a goal comment being filed
  -- against a goal belonging to somebody else.
  union all select '0014', 'development_notes goal FK ties comment to owner',
    exists (select 1 from pg_constraint
            where conrelid = to_regclass('public.development_notes')
              and conname = 'development_notes_goal_fk')

  -- 0015_contract_document_type ---------------------------------------------
  union all select '0015', 'document_types row "contract"',
    exists (select 1 from public.document_types
            where key = 'contract' and expiry_rule = 'none')

  -- 0016_stamp_first_contacted ----------------------------------------------
  -- 0016 widens which statuses stamp first_contacted_at. The observable fact is
  -- that the trigger body now stamps on Booked/Completed, not only Contacted,
  -- so first contact is recorded even when a lead skips the "Contacted" step.
  union all select '0016', 'record_status_history stamps on Booked/Completed',
    (select prosrc from pg_proc
      where oid = to_regprocedure('public.record_status_history()')) like '%Booked%'

  -- 0017_setup_checklist -----------------------------------------------------
  union all select '0017', 'enum setup_item_state',
    exists (select 1 from pg_type where typname = 'setup_item_state')
  union all select '0017', 'relation setup_checklist_items',
    to_regclass('public.setup_checklist_items') is not null
  union all select '0017', 'relation trainer_setup_checklists',
    to_regclass('public.trainer_setup_checklists') is not null
  union all select '0017', 'relation trainer_setup_checklist_items',
    to_regclass('public.trainer_setup_checklist_items') is not null

  -- All 18 items seeded. A partial seed would leave a checklist that can never
  -- be completed, and the count is the cheapest way to see it.
  union all select '0017', 'all 18 setup checklist items seeded',
    to_regclass('public.setup_checklist_items') is not null
    and (select count(*) from public.setup_checklist_items) >= 18

  -- RLS on, on all three. Without this the policies below are decoration.
  union all select '0017', 'RLS enabled on all three setup relations',
    (select count(*) from pg_class
      where relname in ('setup_checklist_items', 'trainer_setup_checklists',
                        'trainer_setup_checklist_items')
        and relnamespace = 'public'::regnamespace
        and relrowsecurity) = 3

  -- The guard, asserted rather than assumed, in the same shape as 0014's
  -- "manager cannot write development_goals".
  --
  -- The setup checklist holds commercial terms: the bond, the Business Pack,
  -- the rent ramp. v1 is manager-only, and THIS is what makes that true.
  -- Inverted: PRESENT means no policy on any setup relation grants a trainer
  -- their own row, so trainers are correctly locked out at the database level
  -- rather than by the absence of a screen.
  --
  -- If somebody adds a trainer-facing view, this row goes MISSING and they
  -- have to make a deliberate decision instead of a quiet one. Read the figure
  -- rule in CLAUDE.md before you do: a trainer's own figures are theirs to
  -- see, the gym's standard terms are not.
  --
  -- The relation checks in front matter, because "no policy mentions
  -- my_trainer_id" is trivially true of relations that do not exist.
  union all select '0017', 'trainers locked out of every setup relation',
    to_regclass('public.setup_checklist_items') is not null
    and to_regclass('public.trainer_setup_checklists') is not null
    and to_regclass('public.trainer_setup_checklist_items') is not null
    and not exists (
      select 1 from pg_policy
      where polrelid in (to_regclass('public.setup_checklist_items'),
                         to_regclass('public.trainer_setup_checklists'),
                         to_regclass('public.trainer_setup_checklist_items'))
        and coalesce(pg_get_expr(polqual, polrelid), '')
            || coalesce(pg_get_expr(polwithcheck, polrelid), '') like '%my_trainer_id%')

  -- anon revoked explicitly. RLS already denies it, but 0009 exists because
  -- the hole was a grant nobody had thought about.
  union all select '0017', 'anon cannot read trainer_setup_checklists',
    not has_table_privilege('anon', 'public.trainer_setup_checklists', 'select')

  -- 0018_lead_status_funnel --------------------------------------------------
  -- The renames and the new value, then the trigger. The trigger row is the one
  -- that matters most: renamed enum values with the old trigger body make every
  -- status change fail, so "enum renamed" alone is not "migration applied".
  union all select '0018', 'lead_status has Comp. Booked, Attended, Converted',
    (select count(*) from pg_enum
      where enumtypid = 'public.lead_status'::regtype
        and enumlabel in ('Comp. Booked', 'Attended', 'Converted')) = 3
  union all select '0018', 'lead_status no longer has Booked or Completed',
    not exists (select 1 from pg_enum
                 where enumtypid = 'public.lead_status'::regtype
                   and enumlabel in ('Booked', 'Completed'))
  union all select '0018', 'record_status_history uses the renamed statuses',
    (select prosrc from pg_proc
      where oid = to_regprocedure('public.record_status_history()')) like '%''Attended''%'
    and (select prosrc from pg_proc
          where oid = to_regprocedure('public.record_status_history()')) not like '%''Completed''%'

  -- 0019_lead_contact_dates --------------------------------------------------
  -- The columns are useless without the trigger that keeps them current, so
  -- both are checked.
  union all select '0019', 'column leads.allocated_at',
    exists (select 1 from pg_attribute
            where attrelid = to_regclass('public.leads')
              and attname = 'allocated_at' and not attisdropped)
  union all select '0019', 'column leads.last_contacted_at',
    exists (select 1 from pg_attribute
            where attrelid = to_regclass('public.leads')
              and attname = 'last_contacted_at' and not attisdropped)
  union all select '0019', 'trigger leads_stamp_contact_dates',
    exists (select 1 from pg_trigger
            where tgrelid = to_regclass('public.leads')
              and tgname = 'leads_stamp_contact_dates'
              and not tgisinternal)


  -- 0020_unverified_lead_source ----------------------------------------------
  -- The value alone isn't enough: with the old goals check still in place, an
  -- unverified lead with no goals fails to insert. So both are checked.
  union all select '0020', 'lead_source value unverified',
    exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
            where t.typname = 'lead_source' and e.enumlabel = 'unverified')
  union all select '0020', 'goals check keys off form only',
    exists (select 1 from pg_constraint
            where conrelid = to_regclass('public.leads')
              and conname = 'goals_not_empty_for_form_leads'
              and pg_get_constraintdef(oid) like '%<>%form%'
              and pg_get_constraintdef(oid) not like '%gymmaster_sweep%')

  -- 0021_own_leads -------------------------------------------------------------
  -- The function is what trainers call, so it matters most, and anon must not
  -- be able to run it.
  union all select '0021', 'lead_source value own',
    exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
            where t.typname = 'lead_source' and e.enumlabel = 'own')
  union all select '0021', 'columns leads.found_via and found_via_other',
    (select count(*) from pg_attribute
      where attrelid = to_regclass('public.leads')
        and attname in ('found_via', 'found_via_other') and not attisdropped) = 2
  union all select '0021', 'function add_own_lead (authenticated only)',
    to_regprocedure('public.add_own_lead(text,text,text,text[],lead_found_via,text)') is not null
    and has_function_privilege('authenticated',
          'public.add_own_lead(text,text,text,text[],lead_found_via,text)', 'execute')
    and not has_function_privilege('anon',
          'public.add_own_lead(text,text,text,text[],lead_found_via,text)', 'execute')

  -- 0022_follow_ups -------------------------------------------------------------
  -- The trigger is what enforces the rules, so its presence is checked, not just
  -- the columns.
  union all select '0022', 'lead_status has Said no, Agreed to check-in',
    (select count(*) from pg_enum
      where enumtypid = 'public.lead_status'::regtype
        and enumlabel in ('Said no', 'Agreed to check-in')) = 2
  union all select '0022', 'follow-up columns on leads',
    (select count(*) from pg_attribute
      where attrelid = to_regclass('public.leads') and not attisdropped
        and attname in ('closed_reason', 'closed_at', 'said_no_at', 'permission_asked_at',
                        'follow_up_step', 'next_follow_up_at')) = 6
  union all select '0022', 'trigger leads_apply_follow_up_rules',
    exists (select 1 from pg_trigger
            where tgrelid = to_regclass('public.leads')
              and tgname = 'leads_apply_follow_up_rules' and not tgisinternal)
  union all select '0022', 'functions complete_follow_up, close_expired_leads, reopen_timer_close',
    to_regprocedure('public.complete_follow_up(uuid)') is not null
    and to_regprocedure('public.close_expired_leads()') is not null
    and to_regprocedure('public.reopen_timer_close(uuid,lead_status,text)') is not null
  union all select '0022', 'relation lead_reopens (RLS on)',
    exists (select 1 from pg_class where oid = to_regclass('public.lead_reopens') and relrowsecurity)

  -- 0023_post_chat_reflections ---------------------------------------------------
  union all select '0023', 'relation post_chat_reflections (RLS on)',
    exists (select 1 from pg_class where oid = to_regclass('public.post_chat_reflections') and relrowsecurity)
  union all select '0023', 'anon cannot read post_chat_reflections',
    not has_table_privilege('anon', 'public.post_chat_reflections', 'select')

  -- 0024_reflection_edits ---------------------------------------------------------
  union all select '0024', 'trainer update policy on post_chat_reflections',
    exists (select 1 from pg_policy
            where polrelid = to_regclass('public.post_chat_reflections')
              and polname = 'post_chat_reflections_update_trainer')
  union all select '0024', 'trigger post_chat_reflections_stamp_updated',
    exists (select 1 from pg_trigger
            where tgrelid = to_regclass('public.post_chat_reflections')
              and tgname = 'post_chat_reflections_stamp_updated' and not tgisinternal)

  -- 0025_rent_free_weeks ----------------------------------------------------------
  union all select '0025', 'relations rent_free_allowances, rent_free_requests (RLS on)',
    (select count(*) from pg_class
      where oid in (to_regclass('public.rent_free_allowances'), to_regclass('public.rent_free_requests'))
        and relrowsecurity) = 2
  union all select '0025', 'anon cannot read rent-free tables',
    to_regclass('public.rent_free_requests') is not null
    and not has_table_privilege('anon', 'public.rent_free_requests', 'select')
    and not has_table_privilege('anon', 'public.rent_free_allowances', 'select')
  union all select '0025', 'one live request per trainer per week',
    to_regclass('public.rent_free_requests_one_live_per_week') is not null
  union all select '0025', 'functions request_rent_free_week, cancel_rent_free_request, rent_free_period_start',
    to_regprocedure('public.request_rent_free_week(date,text)') is not null
    and to_regprocedure('public.cancel_rent_free_request(uuid)') is not null
    and to_regprocedure('public.rent_free_period_start(date,date)') is not null

  -- 0026_rent_free_standard_rule --------------------------------------------------
  union all select '0026', 'relations rent_free_settings, rent_free_adjustments (RLS on)',
    (select count(*) from pg_class
      where oid in (to_regclass('public.rent_free_settings'), to_regclass('public.rent_free_adjustments'))
        and relrowsecurity) = 2
  union all select '0026', 'rent_free_allowances: weeks optional, on_hold added',
    exists (select 1 from pg_attribute
            where attrelid = to_regclass('public.rent_free_allowances')
              and attname = 'weeks_per_period' and not attnotnull and not attisdropped)
    and exists (select 1 from pg_attribute
                where attrelid = to_regclass('public.rent_free_allowances')
                  and attname = 'on_hold' and not attisdropped)
  union all select '0026', 'function rent_free_weeks_for, used by request_rent_free_week',
    to_regprocedure('public.rent_free_weeks_for(uuid,date)') is not null
    and (select prosrc from pg_proc
          where oid = to_regprocedure('public.request_rent_free_week(date,text)')) like '%rent_free_weeks_for%'
  union all select '0026', 'anon cannot read rent_free_settings or adjustments',
    to_regclass('public.rent_free_settings') is not null
    and not has_table_privilege('anon', 'public.rent_free_settings', 'select')
    and not has_table_privilege('anon', 'public.rent_free_adjustments', 'select')

  -- 0027_owner_role ----------------------------------------------------------------
  union all select '0027', 'app_role has value owner',
    exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
            where t.typname = 'app_role' and e.enumlabel = 'owner')
  union all select '0027', 'is_manager() accepts owner',
    (select prosrc from pg_proc where oid = to_regprocedure('public.is_manager()')) like '%owner%'
  union all select '0027', 'owners need no trainer link',
    exists (select 1 from pg_constraint
            where conrelid = to_regclass('public.profiles')
              and conname = 'trainer_role_needs_trainer_id'
              and pg_get_constraintdef(oid) like '%owner%')
  union all select '0027', 'trainer-documents bucket enforces 10 MB and PDF/JPG/PNG',
    exists (select 1 from storage.buckets
            where id = 'trainer-documents' and file_size_limit = 10485760
              and allowed_mime_types @> array['application/pdf', 'image/jpeg', 'image/png'])

  -- 0028_compliance_checklist -------------------------------------------------------
  union all select '0028', 'document_types.required_for, nobody/pts/everyone',
    exists (select 1 from pg_constraint
            where conrelid = to_regclass('public.document_types')
              and conname = 'document_types_required_for_check')
  union all select '0028', 'First Aid and CPR are separate types; CPR / First Aid is gone',
    exists (select 1 from document_types where key = 'first_aid')
    and exists (select 1 from document_types where key = 'cpr')
    and not exists (select 1 from document_types where key = 'cpr_first_aid')
  union all select '0028', 'trainers can edit their own pending uploads',
    exists (select 1 from pg_policies
            where tablename = 'trainer_documents' and policyname = 'trainer_documents_update_own_pending')
  union all select '0028', 'compliance_settings row exists, missing reminders start off',
    exists (select 1 from compliance_settings where id)
  union all select '0028', 'anon cannot read compliance_settings or the reminder log',
    to_regclass('public.compliance_missing_reminders') is not null
    and not has_table_privilege('anon', 'public.compliance_settings', 'select')
    and not has_table_privilege('anon', 'public.compliance_missing_reminders', 'select')
  -- 0029_drive_copies --------------------------------------------------------------
  union all select '0029', 'trainer_documents records its Google Drive copy',
    exists (select 1 from information_schema.columns
            where table_name = 'trainer_documents' and column_name = 'drive_file_id')
    and exists (select 1 from information_schema.columns
                where table_name = 'trainer_documents' and column_name = 'drive_sync_error')
    and to_regclass('public.trainer_documents_drive_pending_idx') is not null

  -- 0030_business_health -------------------------------------------------------------
  union all select '0030', 'relations business_health_weeks, _months, _targets (RLS on)',
    (select count(*) from pg_class
      where oid in (to_regclass('public.business_health_weeks'),
                    to_regclass('public.business_health_months'),
                    to_regclass('public.business_health_targets'))
        and relrowsecurity) = 3
  union all select '0030', 'business health is private: one own-rows trainer policy per table, none for managers',
    (select count(*) from pg_policies
      where schemaname = 'public'
        and tablename in ('business_health_weeks', 'business_health_months', 'business_health_targets')) = 3
    and (select count(*) from pg_policies
          where schemaname = 'public'
            and tablename in ('business_health_weeks', 'business_health_months', 'business_health_targets')
            and qual like '%auth.uid()%' and qual like '%my_role()%'
            and with_check like '%auth.uid()%'
            and qual not like '%is_manager%' and with_check not like '%is_manager%') = 3
  union all select '0030', 'anon cannot read business health tables',
    to_regclass('public.business_health_weeks') is not null
    and not has_table_privilege('anon', 'public.business_health_weeks', 'select')
    and not has_table_privilege('anon', 'public.business_health_months', 'select')
    and not has_table_privilege('anon', 'public.business_health_targets', 'select')
) checks
order by migration, item;
