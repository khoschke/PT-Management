// Business Health dashboard (workbook amendments, item 26; Karl, 12 Dec 2026).
// The Part 9 Business Health Tracker sheet, rebuilt for /admin/business-health.
// Pure functions with no I/O, so the sums can be checked on their own; the page
// loads the rows and passes them in.
//
// Private to the PT who owns it (0030_business_health.sql). Nothing in here
// knows who is looking, and nothing should: the database decides that.

const DAY_MS = 24 * 60 * 60 * 1000;
// Brisbane is AEST all year (no daylight saving), so a fixed offset is exact.
const BRISBANE_OFFSET_MS = 10 * 60 * 60 * 1000;

/** A PT's weekly log row, as stored. Null means "not entered". */
export interface HealthWeek {
  week_start: string; // the Monday, YYYY-MM-DD
  sales_chats: number | null;
  paid_sessions: number | null;
  active_clients: number | null;
  recurring_revenue: number | null;
  note: string | null;
}

/** A PT's monthly log row, as stored. */
export interface HealthMonth {
  month_start: string; // the 1st, YYYY-MM-DD
  clients_at_start: number | null;
  new_clients: number | null;
  clients_lost: number | null;
  referrals: number | null;
  note: string | null;
}

export interface HealthTargets {
  leads_contacted: number | null;
  booking_rate: number | null; // 0 to 1
  sign_on_rate: number | null; // 0 to 1
  sign_ons: number | null;
  paid_sessions: number | null;
  active_clients: number | null;
  sessions_per_client: number | null;
  recurring_revenue: number | null;
  max_churn: number | null; // 0 to 1
  average_stay_months: number | null;
  referrals: number | null;
}

// The tracker sheet's own starting points ("Targets & Settings": rough
// ballparks, edit them to suit you), plus Part 9's "contact 5-10 leads/week"
// for the one the sheet didn't have. None of these is a price, and recurring
// revenue is deliberately left blank: what a PT earns is set by what they
// charge, which is theirs to decide (the figure rule in CLAUDE.md). Whatever a
// PT saves replaces these.
export const DEFAULT_TARGETS: HealthTargets = {
  leads_contacted: 5,
  booking_rate: 0.5,
  sign_on_rate: 0.5,
  sign_ons: 2,
  paid_sessions: 25,
  active_clients: 25,
  sessions_per_client: 2,
  recurring_revenue: null,
  max_churn: 0.05,
  average_stay_months: 12,
  referrals: 2,
};

/** A PT's saved targets over the defaults. A saved row replaces every field, nulls included. */
export function effectiveTargets(saved: HealthTargets | null): HealthTargets {
  return saved ?? DEFAULT_TARGETS;
}

/** Calendar day in Brisbane for an instant, as YYYY-MM-DD. */
export function brisbaneDay(at: string | Date): string {
  const ms = (typeof at === "string" ? Date.parse(at) : at.getTime()) + BRISBANE_OFFSET_MS;
  return new Date(ms).toISOString().slice(0, 10);
}

/** The Monday of the week a calendar day (YYYY-MM-DD) falls in. */
export function mondayOf(day: string): string {
  const ms = Date.parse(`${day}T00:00:00Z`);
  const dow = new Date(ms).getUTCDay(); // 0 Sunday .. 6 Saturday
  const back = (dow + 6) % 7; // days since Monday
  return new Date(ms - back * DAY_MS).toISOString().slice(0, 10);
}

/** The Brisbane week (its Monday) an instant falls in. */
export function weekOf(at: string | Date): string {
  return mondayOf(brisbaneDay(at));
}

/** The first of the month a calendar day falls in. */
export function monthOf(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

/** Add whole weeks to a Monday. */
export function addWeeks(monday: string, weeks: number): string {
  return new Date(Date.parse(`${monday}T00:00:00Z`) + weeks * 7 * DAY_MS).toISOString().slice(0, 10);
}

export function isMonday(day: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && mondayOf(day) === day;
}

export function isFirstOfMonth(day: string): boolean {
  return /^\d{4}-\d{2}-01$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`));
}

/**
 * Paid sessions per active client for a week. Null when there are no active
 * clients (or either number is missing), rather than a divide by zero.
 */
export function sessionsPerClient(paidSessions: number | null, activeClients: number | null): number | null {
  if (paidSessions === null || activeClients === null || activeClients <= 0) return null;
  return paidSessions / activeClients;
}

/**
 * Monthly churn: clients lost this month over clients at the start of it, as
 * the tracker sheet works it out. Null when the month started with nobody.
 */
export function churnRate(clientsLost: number | null, clientsAtStart: number | null): number | null {
  if (clientsLost === null || clientsAtStart === null || clientsAtStart <= 0) return null;
  return clientsLost / clientsAtStart;
}

/** New clients less clients lost. Null if neither is entered. */
export function netChange(month: Pick<HealthMonth, "new_clients" | "clients_lost">): number | null {
  if (month.new_clients === null && month.clients_lost === null) return null;
  return (month.new_clients ?? 0) - (month.clients_lost ?? 0);
}

/**
 * Average length of stay in months, estimated from churn: if a share `c` of
 * clients leave each month, the average client stays about 1 / c months. Uses
 * the last `window` months that have both numbers, pooled (total lost over
 * total at start) so a quiet month with two clients can't swing it.
 *
 * Null when there is nothing logged, or when nobody has left yet: the stay is
 * then longer than the data can show, and printing "infinity" helps nobody.
 */
export function averageStayMonths(months: HealthMonth[], window = 12): number | null {
  const usable = months
    .filter((m) => m.clients_at_start !== null && m.clients_at_start > 0 && m.clients_lost !== null)
    .sort((a, b) => b.month_start.localeCompare(a.month_start))
    .slice(0, window);
  if (usable.length === 0) return null;
  const lost = usable.reduce((sum, m) => sum + (m.clients_lost ?? 0), 0);
  const atStart = usable.reduce((sum, m) => sum + (m.clients_at_start ?? 0), 0);
  if (lost === 0) return null;
  return atStart / lost;
}

/** Only what the auto-filled numbers need from a lead. */
export interface HealthLead {
  allocated_trainer_id: string | null;
  first_contacted_at: string | null;
  status_history: { new_status: string; changed_at: string }[];
}

export interface WeekActivity {
  contacted: number;
  booked: number;
  attended: number;
  signedOn: number;
}

const EMPTY_ACTIVITY: WeekActivity = { contacted: 0, booked: 0, attended: 0, signedOn: 0 };

function firstAt(lead: HealthLead, status: string): string | null {
  let earliest: string | null = null;
  for (const h of lead.status_history) {
    if (h.new_status === status && (earliest === null || h.changed_at < earliest)) earliest = h.changed_at;
  }
  return earliest;
}

/**
 * What the PT's own leads say about each Brisbane week: leads first contacted,
 * consults booked (first reached Comp. Booked), attended, and sign-ons (first
 * reached Converted). Counted in the week each thing FIRST happened, so a lead
 * that bounced back to Comp. Booked isn't counted twice. Only leads allocated
 * to `trainerId` count, which covers own leads (item 8) as well as gym leads.
 */
export function leadActivityByWeek(leads: HealthLead[], trainerId: string): Map<string, WeekActivity> {
  const weeks = new Map<string, WeekActivity>();
  const bump = (at: string | null, field: keyof WeekActivity) => {
    if (!at) return;
    const week = weekOf(at);
    const current = weeks.get(week) ?? { ...EMPTY_ACTIVITY };
    current[field] += 1;
    weeks.set(week, current);
  };
  for (const lead of leads) {
    if (lead.allocated_trainer_id !== trainerId) continue;
    bump(lead.first_contacted_at, "contacted");
    bump(firstAt(lead, "Comp. Booked"), "booked");
    bump(firstAt(lead, "Attended"), "attended");
    bump(firstAt(lead, "Converted"), "signedOn");
  }
  return weeks;
}

/** One week's activity, or zeros for a week with none. */
export function activityFor(weeks: Map<string, WeekActivity>, monday: string): WeekActivity {
  return weeks.get(monday) ?? { ...EMPTY_ACTIVITY };
}

/** Activity summed over the `count` weeks ending with `lastMonday`. */
export function activityOver(weeks: Map<string, WeekActivity>, lastMonday: string, count: number): WeekActivity {
  const total = { ...EMPTY_ACTIVITY };
  for (let i = 0; i < count; i++) {
    const a = activityFor(weeks, addWeeks(lastMonday, -i));
    total.contacted += a.contacted;
    total.booked += a.booked;
    total.attended += a.attended;
    total.signedOn += a.signedOn;
  }
  return total;
}

export type TargetStatus = "on" | "close" | "off";

/**
 * Where a number sits against its target, as the sheet's dashboard coloured
 * it: on track, close (worth a look), or off. "atLeast" targets are met from
 * the target up, and close within 80% of it; "atMost" targets (churn) are met
 * at or under it, and close up to half as much again. Null when there is no
 * number or no target, so nothing is judged on a blank.
 */
export function targetStatus(
  value: number | null,
  target: number | null,
  direction: "atLeast" | "atMost" = "atLeast",
): TargetStatus | null {
  if (value === null || target === null || !Number.isFinite(value)) return null;
  if (direction === "atLeast") {
    if (value >= target) return "on";
    return value >= target * 0.8 ? "close" : "off";
  }
  if (value <= target) return "on";
  return value <= target * 1.5 ? "close" : "off";
}

/** Share of `part` in `whole`, or null when there is nothing to divide by. */
export function ratio(part: number, whole: number): number | null {
  return whole > 0 ? part / whole : null;
}

// --- Export --------------------------------------------------------------

function cell(value: string | number | null): string {
  if (value === null) return "";
  const text = String(value);
  // Neutralise spreadsheet formula injection, as csv.ts does for leads.
  const guarded = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

function toCsv(header: string[], rows: (string | number | null)[][]): string {
  return [header, ...rows].map((r) => r.map(cell).join(",")).join("\n") + "\n";
}

/** The weekly log as CSV, with the portal's auto-filled numbers alongside. */
export function weeksToCsv(rows: HealthWeek[], activity: Map<string, WeekActivity>): string {
  return toCsv(
    [
      "Week starting",
      "Leads contacted (portal)",
      "Consults booked (portal)",
      "Sales chats",
      "Sign-ons (portal)",
      "Paid sessions delivered",
      "Active paying clients",
      "Sessions per client",
      "Recurring revenue",
      "Notes",
    ],
    [...rows]
      .sort((a, b) => a.week_start.localeCompare(b.week_start))
      .map((w) => {
        const a = activityFor(activity, w.week_start);
        const spc = sessionsPerClient(w.paid_sessions, w.active_clients);
        return [
          w.week_start,
          a.contacted,
          a.booked,
          w.sales_chats,
          a.signedOn,
          w.paid_sessions,
          w.active_clients,
          spc === null ? null : Math.round(spc * 100) / 100,
          w.recurring_revenue,
          w.note,
        ];
      }),
  );
}

/** The monthly log as CSV. */
export function monthsToCsv(rows: HealthMonth[]): string {
  return toCsv(
    ["Month", "Active clients at start", "New clients", "Clients lost", "Churn %", "Net change", "Referrals", "Notes"],
    [...rows]
      .sort((a, b) => a.month_start.localeCompare(b.month_start))
      .map((m) => {
        const churn = churnRate(m.clients_lost, m.clients_at_start);
        return [
          m.month_start.slice(0, 7),
          m.clients_at_start,
          m.new_clients,
          m.clients_lost,
          churn === null ? null : Math.round(churn * 1000) / 10,
          netChange(m),
          m.referrals,
          m.note,
        ];
      }),
  );
}
