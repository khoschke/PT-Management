-- Rent-free weeks, set up automatically (Karl, 7 Dec 2026).
--
-- 0025 had the PT Manager type a number of weeks for every trainer. Now:
--
--   * rent_free_settings holds the standard rule, one row: weeks of service
--     before a rent-free week can start, weeks' notice needed, and the weeks
--     for year 1, 2, 3... of an agreement (the last figure carries on). The PT
--     Manager enters it on the Rent-free tab. Nothing is seeded here: the
--     figures come from the PT contract, and contract figures stay out of the
--     repo (the figure rule, CLAUDE.md).
--   * rent_free_allowances becomes each trainer's setup: their commencement
--     date (the anchor, as before), an optional ONGOING figure that overrides
--     the standard (weeks_per_period, now nullable: null follows the
--     standard), and an on-hold flag for a trainer in breach or serving
--     notice, who can't apply while it's on.
--   * rent_free_adjustments holds ONCE-OFF changes: plus or minus weeks for
--     one trainer for one period, with a reason.
--   * rent_free_weeks_for() works out a trainer's weeks for a period, and
--     request_rent_free_week() now uses it and checks the wait, the notice and
--     the hold.
--
-- 0025's tables were empty on live when this was written, so tightening them
-- loses nothing. Safe to re-run.

-- ---------------------------------------------------------------------------
-- The standard rule
-- ---------------------------------------------------------------------------

create table if not exists rent_free_settings (
  id boolean primary key default true check (id),
  wait_weeks integer not null check (wait_weeks between 0 and 104),
  notice_weeks integer not null check (notice_weeks between 0 and 52),
  weeks_by_year integer[] not null check (
    array_length(weeks_by_year, 1) between 1 and 10
    and 0 <= all (weeks_by_year) and 52 >= all (weeks_by_year)
  ),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) default auth.uid()
);

alter table rent_free_settings enable row level security;

-- Everyone signed in reads it (a trainer's page works out their own balance
-- from it); only the PT Manager writes.
drop policy if exists rent_free_settings_select on rent_free_settings;
create policy rent_free_settings_select on rent_free_settings
  for select to authenticated using (true);

drop policy if exists rent_free_settings_write_manager on rent_free_settings;
create policy rent_free_settings_write_manager on rent_free_settings
  for all to authenticated using (is_manager()) with check (is_manager());

revoke all on rent_free_settings from anon;

-- ---------------------------------------------------------------------------
-- Each trainer's setup
-- ---------------------------------------------------------------------------

alter table rent_free_allowances alter column weeks_per_period drop not null;
alter table rent_free_allowances add column if not exists on_hold boolean not null default false;
alter table rent_free_allowances add column if not exists on_hold_reason text check (length(on_hold_reason) <= 500);

comment on column rent_free_allowances.period_anchor is 'Commencement date from the trainer''s agreement. Periods renew on its anniversary.';
comment on column rent_free_allowances.weeks_per_period is 'Ongoing figure for this trainer, overriding the standard rule. Null follows rent_free_settings.';

-- ---------------------------------------------------------------------------
-- Once-off adjustments
-- ---------------------------------------------------------------------------

create table if not exists rent_free_adjustments (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references trainers (id) on delete cascade,
  period_start date not null,
  weeks_delta integer not null check (weeks_delta between -52 and 52 and weeks_delta <> 0),
  reason text not null check (length(btrim(reason)) between 1 and 500),
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);

create index if not exists rent_free_adjustments_trainer_idx on rent_free_adjustments (trainer_id, period_start);

alter table rent_free_adjustments enable row level security;

drop policy if exists rent_free_adjustments_select_manager on rent_free_adjustments;
create policy rent_free_adjustments_select_manager on rent_free_adjustments
  for select to authenticated using (is_manager());

drop policy if exists rent_free_adjustments_select_trainer on rent_free_adjustments;
create policy rent_free_adjustments_select_trainer on rent_free_adjustments
  for select to authenticated using (my_role() = 'trainer' and trainer_id = my_trainer_id());

drop policy if exists rent_free_adjustments_insert_manager on rent_free_adjustments;
create policy rent_free_adjustments_insert_manager on rent_free_adjustments
  for insert to authenticated with check (is_manager());

drop policy if exists rent_free_adjustments_delete_manager on rent_free_adjustments;
create policy rent_free_adjustments_delete_manager on rent_free_adjustments
  for delete to authenticated using (is_manager());

revoke all on rent_free_adjustments from anon;

-- ---------------------------------------------------------------------------
-- A trainer's weeks for the period starting p_period_start. Mirrors
-- effectiveWeeks() in src/lib/rentFree.ts. Null if there's nothing to work it
-- out from (no setup, or no ongoing figure and no standard rule).
-- ---------------------------------------------------------------------------

create or replace function rent_free_weeks_for(p_trainer uuid, p_period_start date)
returns integer
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_allowance rent_free_allowances%rowtype;
  v_by_year integer[];
  v_year integer;
  v_base integer;
  v_adj integer;
begin
  select * into v_allowance from rent_free_allowances where trainer_id = p_trainer;
  if not found then
    return null;
  end if;
  if v_allowance.weeks_per_period is not null then
    v_base := v_allowance.weeks_per_period;
  else
    select weeks_by_year into v_by_year from rent_free_settings limit 1;
    if v_by_year is null then
      return null;
    end if;
    -- A period always starts on the anchor's anniversary, so the difference in
    -- calendar years is exact.
    v_year := greatest(1, extract(year from p_period_start)::int - extract(year from v_allowance.period_anchor)::int + 1);
    v_base := v_by_year[least(v_year, array_length(v_by_year, 1))];
  end if;
  select coalesce(sum(weeks_delta), 0) into v_adj from rent_free_adjustments
   where trainer_id = p_trainer and period_start = p_period_start;
  return greatest(0, v_base + v_adj);
end;
$$;

revoke all on function rent_free_weeks_for(uuid, date) from public, anon;
grant execute on function rent_free_weeks_for(uuid, date) to authenticated;

-- ---------------------------------------------------------------------------
-- A trainer asks for a week (replaces 0025's version).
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
  v_wait integer := 0;
  v_notice integer := 0;
  v_today date := (now() at time zone 'Australia/Brisbane')::date;
  v_from date;
  v_period_start date;
  v_period_end date;
  v_weeks integer;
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

  -- Lock the trainer's setup so two requests at once can't both pass the
  -- balance check.
  select * into v_allowance from rent_free_allowances where trainer_id = v_trainer for update;
  if not found then
    raise exception 'Your rent-free weeks haven''t been set up yet. Ask the PT Manager.' using errcode = 'P0002';
  end if;
  if v_allowance.on_hold then
    raise exception 'Rent-free weeks are on hold for you at the moment. Talk to the PT Manager.' using errcode = 'P0001';
  end if;

  select wait_weeks, notice_weeks into v_wait, v_notice from rent_free_settings limit 1;
  v_wait := coalesce(v_wait, 0);
  v_notice := coalesce(v_notice, 0);

  if p_week_start < v_allowance.period_anchor + v_wait * 7 then
    v_from := v_allowance.period_anchor + v_wait * 7;
    v_from := v_from + ((8 - extract(isodow from v_from)::int) % 7);
    raise exception 'Rent-free weeks can start once you''ve been here % weeks: from %.', v_wait, to_char(v_from, 'FMDD FMMonth YYYY')
      using errcode = '22023';
  end if;
  if p_week_start < v_today + v_notice * 7 then
    raise exception 'Requests need at least % weeks'' notice.', v_notice using errcode = '22023';
  end if;

  if exists (select 1 from rent_free_requests
              where trainer_id = v_trainer and week_start = p_week_start
                and status in ('pending', 'approved')) then
    raise exception 'You''ve already asked for that week.' using errcode = '23505';
  end if;

  v_period_start := rent_free_period_start(v_allowance.period_anchor, p_week_start);
  -- The next period's start: a year and a day on always lands in it.
  v_period_end := rent_free_period_start(v_allowance.period_anchor, v_period_start + 366);
  v_weeks := rent_free_weeks_for(v_trainer, v_period_start);
  if v_weeks is null then
    raise exception 'Your rent-free weeks haven''t been set up yet. Ask the PT Manager.' using errcode = 'P0002';
  end if;

  select count(*) into v_taken from rent_free_requests
   where trainer_id = v_trainer
     and status in ('pending', 'approved')
     and week_start >= v_period_start and week_start < v_period_end;

  if v_taken >= v_weeks then
    raise exception 'You have no rent-free weeks left in that period.' using errcode = 'P0001';
  end if;

  insert into rent_free_requests (trainer_id, week_start, trainer_note)
  values (v_trainer, p_week_start, nullif(btrim(coalesce(p_note, '')), ''))
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function request_rent_free_week(date, text) from public, anon;
grant execute on function request_rent_free_week(date, text) to authenticated;
