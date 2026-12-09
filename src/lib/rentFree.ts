// Rent-free weeks (0025, 0026; Karl, 7 Dec 2026).
//
// Pure date and balance logic, shared by the trainer's page and the PT
// Manager's. The database enforces the same rules in request_rent_free_week()
// and rent_free_weeks_for(); this file is what the pages show. Dates are plain
// "YYYY-MM-DD" strings, worked on as UTC midnights so the server's time zone
// never matters.
//
// Where a trainer's weeks come from, in order:
//   1. an ongoing figure the PT Manager set for that trainer, or else
//   2. the standard rule (rent_free_settings), by which year of their
//      agreement the period is, then
//   3. plus or minus any once-off adjustments for that one period.
//
// The standard rule's figures live in the database, entered by the PT Manager
// on the Rent-free tab, never in this code (the figure rule, CLAUDE.md).

import { brisbaneToday } from "./documents";

export type RentFreeStatus = "pending" | "approved" | "declined" | "cancelled";

/** The standard rule. One row, set by the PT Manager. */
export interface RentFreeSettings {
  /** Weeks of service before a rent-free week can start. */
  wait_weeks: number;
  /** Minimum weeks' notice before a requested week starts. */
  notice_weeks: number;
  /** Weeks in year 1, 2, 3...; the last figure carries on for every later year. */
  weeks_by_year: number[];
  updated_at?: string;
}

/** One trainer's setup. Exists once the PT Manager has entered their commencement date. */
export interface RentFreeAllowance {
  trainer_id: string;
  /** Commencement date from their agreement. Periods renew on its anniversary. */
  period_anchor: string;
  /** Ongoing figure for this trainer, overriding the standard rule. Null follows the standard. */
  weeks_per_period: number | null;
  /** In breach or serving notice: no new requests. */
  on_hold: boolean;
  on_hold_reason: string | null;
  updated_at: string;
}

/** A once-off change to one trainer's weeks for one period. */
export interface RentFreeAdjustment {
  id: string;
  trainer_id: string;
  period_start: string;
  weeks_delta: number;
  reason: string;
  created_at: string;
}

export interface RentFreeRequest {
  id: string;
  trainer_id: string;
  week_start: string;
  status: RentFreeStatus;
  trainer_note: string | null;
  manager_note: string | null;
  requested_at: string;
  decided_at: string | null;
}

export const RENT_FREE_STATUS_LABELS: Record<RentFreeStatus, string> = {
  pending: "Waiting on the PT Manager",
  approved: "Approved",
  declined: "Declined",
  cancelled: "Withdrawn",
};

const DAY_MS = 24 * 60 * 60 * 1000;

function toMs(day: string): number {
  return Date.parse(`${day}T00:00:00Z`);
}

function fromMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(day: string, days: number): string {
  return fromMs(toMs(day) + days * DAY_MS);
}

/** The anchor plus n years. 29 Feb lands on 28 Feb in a non-leap year, as Postgres does. */
function addYears(anchor: string, years: number): string {
  const [y, m, d] = anchor.split("-").map(Number);
  const year = y + years;
  const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return fromMs(Date.UTC(year, m - 1, Math.min(d, lastDay)));
}

export function isMonday(day: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    !Number.isNaN(toMs(day)) &&
    new Date(toMs(day)).getUTCDay() === 1
  );
}

/** Earliest date the rent-free dates accept. Nobody here started before it. */
export const EARLIEST_RENT_FREE_DATE = "2000-01-01";

/**
 * Why a date typed by the PT Manager can't be right, or null when it's fine.
 * Catches a mistyped year (0226 for 2026) and dates too far ahead: from
 * 2000 up to two years after today.
 */
export function rentFreeDateProblem(
  day: string,
  today: string = brisbaneToday(),
): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(toMs(day)))
    return "Enter a date.";
  if (day < EARLIEST_RENT_FREE_DATE)
    return "That date is before 2000. Check the year.";
  if (day > latestRentFreeDate(today))
    return "That date is more than two years away. Check the year.";
  return null;
}

/** The last date rentFreeDateProblem accepts: two years after today. */
export function latestRentFreeDate(today: string = brisbaneToday()): string {
  return addYears(today, 2);
}

/** The first Monday on or after a day. */
export function mondayOnOrAfter(day: string): string {
  const dow = new Date(toMs(day)).getUTCDay();
  return addDays(day, (8 - dow) % 7);
}

/** The period a day falls in, from the anchor: start inclusive, end exclusive (the renewal date). */
export function periodFor(
  anchor: string,
  day: string,
): { start: string; end: string } {
  let n = Number(day.slice(0, 4)) - Number(anchor.slice(0, 4));
  if (addYears(anchor, n) > day) n -= 1;
  return { start: addYears(anchor, n), end: addYears(anchor, n + 1) };
}

/** Which year of their agreement a period is: 1 for the first. */
export function agreementYear(anchor: string, periodStart: string): number {
  return Math.max(
    1,
    Number(periodStart.slice(0, 4)) - Number(anchor.slice(0, 4)) + 1,
  );
}

/** The next `count` Mondays from `from` (default: the Monday after today). */
export function upcomingMondays(
  today: string,
  count: number,
  from?: string,
): string[] {
  const first =
    from && from > today
      ? mondayOnOrAfter(from)
      : mondayOnOrAfter(addDays(today, 1));
  return Array.from({ length: count }, (_, i) => addDays(first, i * 7));
}

/** "Mon 14 Dec to Sun 20 Dec 2026" */
export function weekLabel(weekStart: string): string {
  const fmt = (day: string, withYear: boolean) =>
    new Date(toMs(day))
      .toLocaleDateString("en-AU", {
        timeZone: "UTC",
        weekday: "short",
        day: "numeric",
        month: "short",
        ...(withYear ? { year: "numeric" } : {}),
      })
      .replace(",", "");
  return `${fmt(weekStart, false)} to ${fmt(addDays(weekStart, 6), true)}`;
}

export function dayLabel(day: string): string {
  return new Date(toMs(day)).toLocaleDateString("en-AU", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export interface EffectiveWeeks {
  /** What the trainer has for this period, after everything. */
  weeks: number;
  year: number;
  /** The standard rule's figure for this year, or null if no standard is set. */
  standard: number | null;
  source: "standard" | "ongoing";
  /** Net once-off adjustment for this period. */
  onceOff: number;
}

/** A trainer's weeks for the period starting `periodStart`. Null if nothing is set to work it out from. */
export function effectiveWeeks(
  settings: RentFreeSettings | null,
  allowance: Pick<RentFreeAllowance, "period_anchor" | "weeks_per_period">,
  adjustments: Pick<RentFreeAdjustment, "period_start" | "weeks_delta">[],
  periodStart: string,
): EffectiveWeeks | null {
  const year = agreementYear(allowance.period_anchor, periodStart);
  const byYear = settings?.weeks_by_year ?? [];
  const standard = byYear.length
    ? byYear[Math.min(year, byYear.length) - 1]
    : null;
  const base = allowance.weeks_per_period ?? standard;
  if (base === null) return null;
  const onceOff = adjustments
    .filter((a) => a.period_start === periodStart)
    .reduce((n, a) => n + a.weeks_delta, 0);
  return {
    weeks: Math.max(0, base + onceOff),
    year,
    standard,
    source: allowance.weeks_per_period === null ? "standard" : "ongoing",
    onceOff,
  };
}

/** The earliest Monday a trainer can ask for, given the wait after starting and the notice needed. */
export function earliestRequestable(
  settings: RentFreeSettings | null,
  allowance: Pick<RentFreeAllowance, "period_anchor">,
  today: string,
): string {
  const afterWait = addDays(
    allowance.period_anchor,
    (settings?.wait_weeks ?? 0) * 7,
  );
  const afterNotice = addDays(
    today,
    Math.max(1, (settings?.notice_weeks ?? 0) * 7),
  );
  return mondayOnOrAfter(afterWait > afterNotice ? afterWait : afterNotice);
}

export interface RentFreeBalance extends EffectiveWeeks {
  allowance: number;
  periodStart: string;
  renewsOn: string;
  /** Approved weeks that have started or finished. */
  used: number;
  /** Approved weeks still to come. */
  booked: number;
  pending: number;
  /** What's left to ask for: pending requests are held against it. */
  left: number;
}

/** The balance for the period that `day` falls in (today, by default). Null if the weeks can't be worked out. */
export function rentFreeBalance(
  settings: RentFreeSettings | null,
  allowance: Pick<RentFreeAllowance, "period_anchor" | "weeks_per_period">,
  adjustments: Pick<RentFreeAdjustment, "period_start" | "weeks_delta">[],
  requests: Pick<RentFreeRequest, "week_start" | "status">[],
  today: string = brisbaneToday(),
  day: string = today,
): RentFreeBalance | null {
  const { start, end } = periodFor(allowance.period_anchor, day);
  const eff = effectiveWeeks(settings, allowance, adjustments, start);
  if (!eff) return null;
  let used = 0;
  let booked = 0;
  let pending = 0;
  for (const r of requests) {
    if (r.week_start < start || r.week_start >= end) continue;
    if (r.status === "pending") pending++;
    else if (r.status === "approved") {
      if (r.week_start <= today) used++;
      else booked++;
    }
  }
  return {
    ...eff,
    allowance: eff.weeks,
    periodStart: start,
    renewsOn: end,
    used,
    booked,
    pending,
    left: Math.max(0, eff.weeks - used - booked - pending),
  };
}

/** Can this week still be asked for, before the database's own check? A message if not. */
export function requestProblem(
  settings: RentFreeSettings | null,
  allowance: Pick<
    RentFreeAllowance,
    "period_anchor" | "weeks_per_period" | "on_hold"
  > | null,
  adjustments: Pick<RentFreeAdjustment, "period_start" | "weeks_delta">[],
  requests: Pick<RentFreeRequest, "week_start" | "status">[],
  weekStart: string,
  today: string = brisbaneToday(),
): string | null {
  if (!allowance)
    return "Your rent-free weeks haven't been set up yet. Ask the PT Manager.";
  if (allowance.on_hold)
    return "Rent-free weeks are on hold for you at the moment. Talk to the PT Manager.";
  if (!isMonday(weekStart)) return "Pick a week starting on a Monday.";
  if (weekStart <= today) return "Pick a week that hasn't started yet.";
  const wait = settings?.wait_weeks ?? 0;
  if (weekStart < addDays(allowance.period_anchor, wait * 7)) {
    return `Rent-free weeks can start once you've been here ${wait} weeks: from ${dayLabel(mondayOnOrAfter(addDays(allowance.period_anchor, wait * 7)))}.`;
  }
  const notice = settings?.notice_weeks ?? 0;
  if (weekStart < addDays(today, notice * 7)) {
    return `Requests need at least ${notice} week${notice === 1 ? "" : "s"}' notice. The earliest week you can ask for starts ${dayLabel(earliestRequestable(settings, allowance, today))}.`;
  }
  if (
    requests.some(
      (r) =>
        r.week_start === weekStart &&
        (r.status === "pending" || r.status === "approved"),
    )
  ) {
    return "You've already asked for that week.";
  }
  const b = rentFreeBalance(
    settings,
    allowance,
    adjustments,
    requests,
    today,
    weekStart,
  );
  if (!b)
    return "Your rent-free weeks haven't been set up yet. Ask the PT Manager.";
  if (b.left < 1) return "You have no rent-free weeks left in that period.";
  return null;
}
