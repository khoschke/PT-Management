-- Rent-free weeks (Karl, 7 Dec 2026).
--
-- A trainer can ask for a rent-free week from the portal. The PT Manager gets
-- an email, then approves or declines it at /admin/rent-free. The portal keeps
-- the log and the balance: how many weeks each trainer has in their current
-- period, how many are used, booked or waiting, and when the period renews.
--
-- How many weeks a trainer gets, and the date their period runs from, are set
-- per trainer by the PT Manager from that trainer's own agreement. Nothing is
-- seeded and there is no default: the portal does not decide anyone's
-- entitlement (see the figure rule in CLAUDE.md). A trainer with no allowance
-- row can't request a week until one is set.
--
-- Periods run for a year from the anchor date and renew on its anniversary.
-- Unused weeks do not carry over. A week counts against the period its Monday
-- falls in. Pending requests count against the balance too, so a trainer
-- can't put in more requests than they have weeks.
--
-- Trainers never write these tables directly. They go through
-- request_rent_free_week() and cancel_rent_free_request(), which check the
-- rules in one place. The PT Manager writes both tables directly (setting
-- allowances, deciding requests, logging a week on a trainer's behalf).
--
-- Nothing is deleted. A withdrawn request is marked cancelled so the log stays
-- whole.
--
-- Safe to re-run.

-- ---------------------------------------------------------------------------
-- Allowances: one row per trainer, set by the PT Manager.
-- ---------------------------------------------------------------------------

create table if not exists rent_free_allowances (
  trainer_id uuid primary key references trainers (id) on delete cascade,
  weeks_per_period integer not null check (weeks_per_period between 0 and 52),
  period_anchor date not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) default auth.uid()
);

alter table rent_free_allowances enable row level security;

drop policy if exists rent_free_allowances_select_manager on rent_free_allowances;
create policy rent_free_allowances_select_manager on rent_free_allowances
  for select to authenticated using (is_manager());

drop policy if exists rent_free_allowances_select_trainer on rent_free_allowances;
create policy rent_free_allowances_select_trainer on rent_free_allowances
  for select to authenticated using (my_role() = 'trainer' and trainer_id = my_trainer_id());

drop policy if exists rent_free_allowances_write_manager on rent_free_allowances;
create policy rent_free_allowances_write_manager on rent_free_allowances
  for all to authenticated using (is_manager()) with check (is_manager());

revoke all on rent_free_allowances from anon;

-- ---------------------------------------------------------------------------
-- Requests: one row per week asked for.
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_type where typname = 'rent_free_status') then
    create type rent_free_status as enum ('pending', 'approved', 'declined', 'cancelled');
  end if;
end $$;

create table if not exists rent_free_requests (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references trainers (id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  status rent_free_status not null default 'pending',
  trainer_note text check (length(trainer_note) <= 1000),
  manager_note text check (length(manager_note) <= 1000),
  requested_by uuid references auth.users (id) default auth.uid(),
  requested_at timestamptz not null default now(),
  decided_by uuid references auth.users (id),
  decided_at timestamptz
);

-- One live request per trainer per week. Declined and cancelled ones don't
-- block asking again.
create unique index if not exists rent_free_requests_one_live_per_week
  on rent_free_requests (trainer_id, week_start)
  where status in ('pending', 'approved');

create index if not exists rent_free_requests_trainer_idx on rent_free_requests (trainer_id, week_start);

alter table rent_free_requests enable row level security;

drop policy if exists rent_free_requests_select_manager on rent_free_requests;
create policy rent_free_requests_select_manager on rent_free_requests
  for select to authenticated using (is_manager());

drop policy if exists rent_free_requests_select_trainer on rent_free_requests;
create policy rent_free_requests_select_trainer on rent_free_requests
  for select to authenticated using (my_role() = 'trainer' and trainer_id = my_trainer_id());

drop policy if exists rent_free_requests_insert_manager on rent_free_requests;
create policy rent_free_requests_insert_manager on rent_free_requests
  for insert to authenticated with check (is_manager());

drop policy if exists rent_free_requests_update_manager on rent_free_requests;
create policy rent_free_requests_update_manager on rent_free_requests
  for update to authenticated using (is_manager()) with check (is_manager());

revoke all on rent_free_requests from anon;

-- ---------------------------------------------------------------------------
-- The period a date falls in, from an anchor date: [start, end). Mirrors
-- periodFor() in src/lib/rentFree.ts. Adding years to 29 Feb lands on 28 Feb,
-- in both.
-- ---------------------------------------------------------------------------

create or replace function rent_free_period_start(p_anchor date, p_day date)
returns date
language plpgsql
immutable
set search_path = public
as $$
declare
  n integer := extract(year from p_day)::int - extract(year from p_anchor)::int;
begin
  if (p_anchor + make_interval(years => n))::date > p_day then
    n := n - 1;
  end if;
  return (p_anchor + make_interval(years => n))::date;
end;
$$;

-- ---------------------------------------------------------------------------
-- A trainer asks for a week. Returns the new request's id.
-- ---------------------------------------------------------------------------

create or replace function request_rent_free_week(p_week_start date, p_note text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trainer uuid := my_trainer_id();
  v_allowance rent_free_allowances%rowtype;
  v_today date := (now() at time zone 'Australia/Brisbane')::date;
  v_period_start date;
  v_period_end date;
  v_taken integer;
  v_id uuid;
begin
  if my_role() is distinct from 'trainer' or v_trainer is null then
    raise exception 'Only trainers can request a rent-free week.' using errcode = '42501';
  end if;
  if p_week_start is null or extract(isodow from p_week_start) <> 1 then
    raise exception 'Pick a week starting on a Monday.' using errcode = '22023';
  end if;
  if p_week_start <= v_today then
    raise exception 'Pick a week that hasn''t started yet.' using errcode = '22023';
  end if;
  if p_week_start > v_today + 730 then
    raise exception 'Pick a week within the next two years.' using errcode = '22023';
  end if;

  -- Lock the trainer's allowance so two requests at once can't both pass the
  -- balance check.
  select * into v_allowance from rent_free_allowances where trainer_id = v_trainer for update;
  if not found then
    raise exception 'Your rent-free weeks haven''t been set up yet. Ask the PT Manager.' using errcode = 'P0002';
  end if;

  if exists (select 1 from rent_free_requests
              where trainer_id = v_trainer and week_start = p_week_start
                and status in ('pending', 'approved')) then
    raise exception 'You''ve already asked for that week.' using errcode = '23505';
  end if;

  v_period_start := rent_free_period_start(v_allowance.period_anchor, p_week_start);
  -- The next period's start: a year and a day on always lands in it.
  v_period_end := rent_free_period_start(v_allowance.period_anchor, v_period_start + 366);

  select count(*) into v_taken from rent_free_requests
   where trainer_id = v_trainer
     and status in ('pending', 'approved')
     and week_start >= v_period_start and week_start < v_period_end;

  if v_taken >= v_allowance.weeks_per_period then
    raise exception 'You have no rent-free weeks left in that period.' using errcode = 'P0001';
  end if;

  insert into rent_free_requests (trainer_id, week_start, trainer_note)
  values (v_trainer, p_week_start, nullif(btrim(coalesce(p_note, '')), ''))
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- A trainer withdraws a request: a pending one, or an approved week that
-- hasn't started. Returns the status it had, so the caller can tell the
-- PT Manager when an approved week is given back.
-- ---------------------------------------------------------------------------

create or replace function cancel_rent_free_request(p_id uuid)
returns rent_free_status
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trainer uuid := my_trainer_id();
  v_row rent_free_requests%rowtype;
  v_today date := (now() at time zone 'Australia/Brisbane')::date;
begin
  if my_role() is distinct from 'trainer' or v_trainer is null then
    raise exception 'Only trainers can withdraw their own requests.' using errcode = '42501';
  end if;
  select * into v_row from rent_free_requests where id = p_id and trainer_id = v_trainer for update;
  if not found then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if v_row.status not in ('pending', 'approved') or v_row.week_start <= v_today then
    raise exception 'That request can''t be withdrawn.' using errcode = '22023';
  end if;
  update rent_free_requests
     set status = 'cancelled', decided_by = auth.uid(), decided_at = now()
   where id = p_id;
  return v_row.status;
end;
$$;

revoke all on function request_rent_free_week(date, text) from public, anon;
revoke all on function cancel_rent_free_request(uuid) from public, anon;
grant execute on function request_rent_free_week(date, text) to authenticated;
grant execute on function cancel_rent_free_request(uuid) to authenticated;
