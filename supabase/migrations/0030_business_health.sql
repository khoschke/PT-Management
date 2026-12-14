-- Business Health dashboard (workbook amendments, item 26; Karl, 12 Dec 2026).
--
-- The Part 9 Business Health Tracker, rebuilt in the portal at
-- /admin/business-health: a weekly log, a monthly log and each PT's own
-- targets. Optional for every PT.
--
-- PRIVATE TO THE PT WHO OWNS IT. This is a PT's own business and money, so
-- unlike My numbers it has no manager view, no sharing switch and no admin
-- screen. That is enforced here, not only on the page:
--
--   * Every row is keyed on the signed-in account itself (auth.uid()), not on
--     a trainer_id. A trainer_id is a link the PT Manager can edit on a
--     profile; auth.uid() is not, so nobody can point their own account at
--     another PT's rows.
--   * There is exactly one policy per table, and it requires both that the
--     row is yours and that you are signed in as a trainer. No policy calls
--     is_manager(), so the PT Manager, the owners and staff read and write
--     nothing here, their own or anyone else's.
--   * anon has no grants.
--
-- What this cannot stop, and the page says so plainly: the service role key
-- and the Supabase dashboard bypass RLS, as they do for every table. No portal
-- code reads these tables with the service role.
--
-- When a PT leaves they can export their rows and then delete them from the
-- page. Deleting the auth account also deletes them (on delete cascade).
--
-- Leads contacted, consults booked and sign-ons are NOT stored: the page
-- works them out from the PT's own leads each time, so they can't drift.
--
-- Safe to re-run.

create table if not exists business_health_weeks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- The Monday the week starts on (Brisbane calendar).
  week_start date not null check (extract(isodow from week_start) = 1),
  sales_chats integer check (sales_chats between 0 and 1000),
  paid_sessions integer check (paid_sessions between 0 and 1000),
  active_clients integer check (active_clients between 0 and 1000),
  recurring_revenue numeric(10, 2) check (recurring_revenue between 0 and 1000000),
  note text check (length(note) <= 2000),
  updated_at timestamptz not null default now(),
  primary key (user_id, week_start)
);

create table if not exists business_health_months (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- The first of the month.
  month_start date not null check (extract(day from month_start) = 1),
  clients_at_start integer check (clients_at_start between 0 and 1000),
  new_clients integer check (new_clients between 0 and 1000),
  clients_lost integer check (clients_lost between 0 and 1000),
  referrals integer check (referrals between 0 and 1000),
  -- The why behind each cancellation, which is where the lesson is.
  note text check (length(note) <= 2000),
  updated_at timestamptz not null default now(),
  primary key (user_id, month_start)
);

-- One row per PT, only once they change a target. Until then the page shows
-- the tracker's starting points. Null means "no target for this one".
create table if not exists business_health_targets (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  leads_contacted numeric(8, 2) check (leads_contacted >= 0),
  booking_rate numeric(5, 4) check (booking_rate between 0 and 1),
  sign_on_rate numeric(5, 4) check (sign_on_rate between 0 and 1),
  sign_ons numeric(8, 2) check (sign_ons >= 0),
  paid_sessions numeric(8, 2) check (paid_sessions >= 0),
  active_clients numeric(8, 2) check (active_clients >= 0),
  sessions_per_client numeric(5, 2) check (sessions_per_client >= 0),
  recurring_revenue numeric(10, 2) check (recurring_revenue >= 0),
  max_churn numeric(5, 4) check (max_churn between 0 and 1),
  average_stay_months numeric(6, 2) check (average_stay_months >= 0),
  referrals numeric(8, 2) check (referrals >= 0),
  updated_at timestamptz not null default now()
);

alter table business_health_weeks enable row level security;
alter table business_health_months enable row level security;
alter table business_health_targets enable row level security;

drop policy if exists business_health_weeks_own on business_health_weeks;
create policy business_health_weeks_own on business_health_weeks
  for all to authenticated
  using (user_id = auth.uid() and my_role() = 'trainer')
  with check (user_id = auth.uid() and my_role() = 'trainer');

drop policy if exists business_health_months_own on business_health_months;
create policy business_health_months_own on business_health_months
  for all to authenticated
  using (user_id = auth.uid() and my_role() = 'trainer')
  with check (user_id = auth.uid() and my_role() = 'trainer');

drop policy if exists business_health_targets_own on business_health_targets;
create policy business_health_targets_own on business_health_targets
  for all to authenticated
  using (user_id = auth.uid() and my_role() = 'trainer')
  with check (user_id = auth.uid() and my_role() = 'trainer');

revoke all on business_health_weeks, business_health_months, business_health_targets from anon;
grant select, insert, update, delete
  on business_health_weeks, business_health_months, business_health_targets to authenticated;

comment on table business_health_weeks is
  'Item 26. A PT''s private weekly business log. Readable and writable only by the owning trainer account (RLS on auth.uid()); no manager policy, deliberately.';
comment on table business_health_months is
  'Item 26. A PT''s private monthly log (churn, referrals). Owning trainer account only; no manager policy, deliberately.';
comment on table business_health_targets is
  'Item 26. A PT''s own targets for the Business Health dashboard. Owning trainer account only; no manager policy, deliberately.';
