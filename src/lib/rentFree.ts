// Rent-free weeks (0025_rent_free_weeks.sql; Karl, 7 Dec 2026).
//
// Pure date and balance logic, shared by the trainer's page and the PT
// Manager's. The database enforces the same rules in request_rent_free_week();
// this file is what the pages show. Dates are plain "YYYY-MM-DD" strings,
// worked on as UTC midnights so the server's time zone never matters.
//
// How many weeks a trainer gets is set per trainer by the PT Manager from that
// trainer's agreement. There is no default here on purpose.

import { brisbaneToday } from "./documents";

export type RentFreeStatus = "pending" | "approved" | "declined" | "cancelled";

export interface RentFreeAllowance {
  trainer_id: string;
  weeks_per_period: number;
  period_anchor: string;
  updated_at: string;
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
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(toMs(day)) && new Date(toMs(day)).getUTCDay() === 1;
}

/** The period a day falls in, from the anchor: start inclusive, end exclusive (the renewal date). */
export function periodFor(anchor: string, day: string): { start: string; end: string } {
  let n = Number(day.slice(0, 4)) - Number(anchor.slice(0, 4));
  if (addYears(anchor, n) > day) n -= 1;
  return { start: addYears(anchor, n), end: addYears(anchor, n + 1) };
}

/** The next `count` Mondays after today (a week that has started can't be asked for). */
export function upcomingMondays(today: string, count: number): string[] {
  const dow = new Date(toMs(today)).getUTCDay();
  const first = addDays(today, ((8 - dow) % 7) || 7);
  return Array.from({ length: count }, (_, i) => addDays(first, i * 7));
}

/** "Mon 14 Dec to Sun 20 Dec 2026" */
export function weekLabel(weekStart: string): string {
  const fmt = (day: string, withYear: boolean) =>
    new Date(toMs(day)).toLocaleDateString("en-AU", {
      timeZone: "UTC",
      weekday: "short",
      day: "numeric",
      month: "short",
      ...(withYear ? { year: "numeric" } : {}),
    }).replace(",", "");
  return `${fmt(weekStart, false)} to ${fmt(addDays(weekStart, 6), true)}`;
}

export function dayLabel(day: string): string {
  return new Date(toMs(day)).toLocaleDateString("en-AU", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
}

export interface RentFreeBalance {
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

/** The balance for the period that `day` falls in (today, by default). */
export function rentFreeBalance(
  allowance: Pick<RentFreeAllowance, "weeks_per_period" | "period_anchor">,
  requests: Pick<RentFreeRequest, "week_start" | "status">[],
  today: string = brisbaneToday(),
  day: string = today,
): RentFreeBalance {
  const { start, end } = periodFor(allowance.period_anchor, day);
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
    allowance: allowance.weeks_per_period,
    periodStart: start,
    renewsOn: end,
    used,
    booked,
    pending,
    left: Math.max(0, allowance.weeks_per_period - used - booked - pending),
  };
}

/** Can this week still be asked for, before the database's own check? A message if not. */
export function requestProblem(
  allowance: Pick<RentFreeAllowance, "weeks_per_period" | "period_anchor"> | null,
  requests: Pick<RentFreeRequest, "week_start" | "status">[],
  weekStart: string,
  today: string = brisbaneToday(),
): string | null {
  if (!allowance) return "Your rent-free weeks haven't been set up yet. Ask the PT Manager.";
  if (!isMonday(weekStart)) return "Pick a week starting on a Monday.";
  if (weekStart <= today) return "Pick a week that hasn't started yet.";
  if (requests.some((r) => r.week_start === weekStart && (r.status === "pending" || r.status === "approved"))) {
    return "You've already asked for that week.";
  }
  if (rentFreeBalance(allowance, requests, today, weekStart).left < 1) {
    return "You have no rent-free weeks left in that period.";
  }
  return null;
}
