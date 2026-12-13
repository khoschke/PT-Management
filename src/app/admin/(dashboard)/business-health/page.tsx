import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  activityFor,
  activityOver,
  addWeeks,
  averageStayMonths,
  brisbaneDay,
  churnRate,
  effectiveTargets,
  leadActivityByWeek,
  monthOf,
  netChange,
  ratio,
  sessionsPerClient,
  targetStatus,
  weekOf,
  type TargetStatus,
} from "@/lib/businessHealth";
import { loadBusinessHealth } from "./data";
import BusinessHealthLogs from "./components/BusinessHealthLogs";

export const dynamic = "force-dynamic";

// Business Health (workbook amendments, item 26; Karl, 12 Dec 2026). Part 9's
// Business Health Tracker sheet as a portal page: weekly and monthly logs, and
// the latest of each against the PT's own targets.
//
// PRIVATE TO THE PT. Trainers only, and only their own rows: RLS in
// 0030_business_health.sql enforces it, with no manager policy at all. There
// is no manager view, no Trainer filter, and no admin screen that reads these
// tables. Don't add one: Karl decided against it, so the PT Manager can't be
// asked to look, and a PT who wants to share shows it from their own login.

const card =
  "rounded-2xl border border-black/5 bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]";

const STATUS_TEXT: Record<TargetStatus, { label: string; className: string }> = {
  on: { label: "On track", className: "bg-green-100 text-green-800" },
  close: { label: "Close", className: "bg-amber-100 text-amber-900" },
  off: { label: "Worth a look", className: "bg-red-100 text-red-800" },
};

function weekLabel(monday: string): string {
  return new Date(`${monday}T00:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
}

function monthLabel(first: string): string {
  return new Date(`${first}T00:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", month: "long", year: "numeric" });
}

const pct = (v: number | null) => (v === null ? "n/a" : `${Math.round(v * 1000) / 10}%`);
const money = (v: number | null) =>
  v === null ? "n/a" : v.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
const plain = (v: number | null, dp = 0) => (v === null ? "n/a" : (Math.round(v * 10 ** dp) / 10 ** dp).toString());

function Tile({
  label,
  value,
  target,
  status,
  source,
}: {
  label: string;
  value: string;
  target?: string | null;
  status?: TargetStatus | null;
  source?: string;
}) {
  return (
    <div className={card}>
      <p className="text-xs font-semibold uppercase tracking-wide text-secondary-label">{label}</p>
      <p className="mt-2 text-[28px] font-semibold leading-none tracking-tight text-foreground tabular-nums">{value}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-secondary-label">
        {target && <span className="tabular-nums">Target {target}</span>}
        {status && (
          <span className={`rounded-full px-2 py-0.5 font-semibold ${STATUS_TEXT[status].className}`}>
            {STATUS_TEXT[status].label}
          </span>
        )}
        {source && <span>{source}</span>}
      </div>
    </div>
  );
}

export default async function BusinessHealthPage() {
  const user = await getCurrentUser();
  if (!user?.profile) redirect("/admin/login");
  // Trainers only. Everyone else is sent home, and RLS would hand them nothing
  // anyway: there is no route here to anyone else's dashboard.
  if (user.profile.role !== "trainer" || !user.profile.trainer_id) redirect("/admin");
  const trainerId = user.profile.trainer_id;

  const data = await loadBusinessHealth(user, trainerId);
  const targets = effectiveTargets(data.targets);
  const activity = leadActivityByWeek(data.leads, trainerId);

  const today = brisbaneDay(new Date());
  const thisWeek = weekOf(new Date());
  const thisMonth = monthOf(today);

  // The dashboard shows the latest logged week, as the sheet did, or this week
  // when nothing is logged yet.
  const latest = data.weeks[0] ?? null;
  const shownWeek = latest?.week_start ?? thisWeek;
  const a = activityFor(activity, shownWeek);
  const spc = sessionsPerClient(latest?.paid_sessions ?? null, latest?.active_clients ?? null);

  // Funnel rates over four weeks to the shown week, so one quiet week can't
  // read as a collapse.
  const four = activityOver(activity, shownWeek, 4);
  const bookingRate = ratio(four.booked, four.contacted);
  const signOnRate = ratio(four.signedOn, four.booked);

  const latestMonth = data.months[0] ?? null;
  const churn = latestMonth ? churnRate(latestMonth.clients_lost, latestMonth.clients_at_start) : null;
  const stay = averageStayMonths(data.months);

  // Recent weeks for the log table: the last 12, logged or not, so a gap shows.
  const recentWeeks = Array.from({ length: 12 }, (_, i) => addWeeks(thisWeek, -i));

  return (
    <div>
      <h1 className="display-heading text-[28px] text-foreground">Business health</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-secondary-label">
        Part 9&rsquo;s three sets of numbers in one place: your sales funnel and business each week, and your client
        experience each month. Leads contacted, consults booked and sign-ons fill in from your leads in the portal. The
        rest you enter. It&rsquo;s optional, and five minutes a week beats a perfect system you never open.
      </p>

      <section className="mt-5 rounded-2xl bg-fill px-5 py-4 text-sm text-foreground">
        <p className="font-semibold">Private to you</p>
        <p className="mt-1 text-secondary-label">
          Only you can see this in the portal. The PT Manager can&rsquo;t, and there&rsquo;s no setting that changes
          that. Like any app, the system administrator has technical access to the database, but your dashboard is never
          viewed. If you want to share something, show it from your own login. When you leave, you can export it and
          then delete it (bottom of the page).
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">
          Week of {weekLabel(shownWeek)}
          {latest ? "" : " (nothing logged yet)"}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile
            label="Leads contacted"
            value={plain(a.contacted)}
            target={plain(targets.leads_contacted)}
            status={targetStatus(a.contacted, targets.leads_contacted)}
            source="From your leads"
          />
          <Tile label="Consults booked" value={plain(a.booked)} source="From your leads" />
          <Tile label="Sales chats" value={plain(latest?.sales_chats ?? null)} />
          <Tile
            label="Sign-ons"
            value={plain(a.signedOn)}
            target={plain(targets.sign_ons)}
            status={targetStatus(a.signedOn, targets.sign_ons)}
            source="From your leads"
          />
          <Tile
            label="Paid sessions"
            value={plain(latest?.paid_sessions ?? null)}
            target={plain(targets.paid_sessions)}
            status={targetStatus(latest?.paid_sessions ?? null, targets.paid_sessions)}
          />
          <Tile
            label="Active paying clients"
            value={plain(latest?.active_clients ?? null)}
            target={plain(targets.active_clients)}
            status={targetStatus(latest?.active_clients ?? null, targets.active_clients)}
          />
          <Tile
            label="Sessions per client"
            value={plain(spc, 1)}
            target={plain(targets.sessions_per_client, 1)}
            status={targetStatus(spc, targets.sessions_per_client)}
          />
          <Tile
            label="Recurring revenue"
            value={money(latest?.recurring_revenue ?? null)}
            target={targets.recurring_revenue === null ? null : money(targets.recurring_revenue)}
            status={targetStatus(latest?.recurring_revenue ?? null, targets.recurring_revenue)}
          />
        </div>

        <h2 className="mt-6 text-xs font-semibold uppercase tracking-wide text-secondary-label">
          Your funnel, last 4 weeks
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile
            label="Contacted to booked"
            value={pct(bookingRate)}
            target={targets.booking_rate === null ? null : pct(targets.booking_rate)}
            status={targetStatus(bookingRate, targets.booking_rate)}
            source={`${four.booked} of ${four.contacted}`}
          />
          <Tile
            label="Booked to signed on"
            value={pct(signOnRate)}
            target={targets.sign_on_rate === null ? null : pct(targets.sign_on_rate)}
            status={targetStatus(signOnRate, targets.sign_on_rate)}
            source={`${four.signedOn} of ${four.booked}`}
          />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">
          {latestMonth ? monthLabel(latestMonth.month_start) : "This month (nothing logged yet)"}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile
            label="Monthly churn"
            value={pct(churn)}
            target={targets.max_churn === null ? null : `under ${pct(targets.max_churn)}`}
            status={targetStatus(churn, targets.max_churn, "atMost")}
          />
          <Tile
            label="Average stay"
            value={stay === null ? "n/a" : `${plain(stay, 1)} mo`}
            target={targets.average_stay_months === null ? null : `${plain(targets.average_stay_months)} mo`}
            status={targetStatus(stay, targets.average_stay_months)}
            source="Estimated from your churn, last 12 months"
          />
          <Tile
            label="Referrals"
            value={plain(latestMonth?.referrals ?? null)}
            target={plain(targets.referrals)}
            status={targetStatus(latestMonth?.referrals ?? null, targets.referrals)}
          />
          <Tile label="Net change in clients" value={latestMonth ? plain(netChange(latestMonth)) : "n/a"} />
        </div>
        <p className="mt-3 max-w-2xl text-xs text-secondary-label">
          A churn spike with falling referrals is an experience problem, not a marketing one. Read the two together.
        </p>
      </section>

      <BusinessHealthLogs
        weeks={data.weeks}
        months={data.months}
        targets={targets}
        hasSavedTargets={data.targets !== null}
        recentWeeks={recentWeeks}
        activity={Object.fromEntries(recentWeeks.map((w) => [w, activityFor(activity, w)]))}
        thisWeek={thisWeek}
        thisMonth={thisMonth}
      />
    </div>
  );
}
