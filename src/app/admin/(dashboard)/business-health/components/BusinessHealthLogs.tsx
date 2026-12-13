"use client";

import { useState, useTransition } from "react";
import {
  churnRate,
  netChange,
  sessionsPerClient,
  type HealthMonth,
  type HealthTargets,
  type HealthWeek,
  type WeekActivity,
} from "@/lib/businessHealth";
import {
  deleteAllBusinessHealth,
  deleteMonth,
  deleteWeek,
  resetTargets,
  saveMonth,
  saveTargets,
  saveWeek,
} from "../actions";

const card =
  "rounded-2xl border border-black/5 bg-surface p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]";
const input =
  "mt-1.5 w-full rounded-xl border-none bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-foreground";
const labelClass = "block text-sm font-medium text-foreground";
const primary = "press rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-white disabled:opacity-40";
const secondary = "press rounded-full bg-fill px-4 py-2 text-sm font-semibold text-foreground disabled:opacity-40";
const h2 = "text-xs font-semibold uppercase tracking-wide text-secondary-label";

type Result = { ok: boolean; message?: string };

function useRunner() {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  function run(fn: () => Promise<Result>, success: string, after?: () => void) {
    setMessage(null);
    startTransition(async () => {
      const r = await fn();
      setMessage(r.ok ? { ok: true, text: success } : { ok: false, text: r.message ?? "Something went wrong." });
      if (r.ok) after?.();
    });
  }
  return { message, isPending, run };
}

function Message({ message }: { message: { ok: boolean; text: string } | null }) {
  if (!message) return null;
  return (
    <p role="status" className={`mt-2 text-sm ${message.ok ? "text-green-800" : "text-red-700"}`}>
      {message.text}
    </p>
  );
}

// Inputs hold strings so a blank stays blank; they become numbers (or null)
// only on save.
const toText = (v: number | null) => (v === null ? "" : String(v));
const toNum = (s: string): number | null => (s.trim() === "" ? null : Number(s));

function weekLabel(monday: string): string {
  return new Date(`${monday}T00:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", day: "numeric", month: "short" });
}

function monthLabel(first: string): string {
  return new Date(`${first}T00:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", month: "short", year: "numeric" });
}

function NumberField({
  id,
  label,
  value,
  onChange,
  hint,
  step = "1",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  step?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={input}
      />
      {hint && <p className="mt-1 text-xs text-secondary-label">{hint}</p>}
    </div>
  );
}

function WeeklyLog({
  weeks,
  recentWeeks,
  activity,
  thisWeek,
}: {
  weeks: HealthWeek[];
  recentWeeks: string[];
  activity: Record<string, WeekActivity>;
  thisWeek: string;
}) {
  const byWeek = new Map(weeks.map((w) => [w.week_start, w]));
  const blank = (week: string) => {
    const w = byWeek.get(week);
    return {
      week,
      sales: toText(w?.sales_chats ?? null),
      sessions: toText(w?.paid_sessions ?? null),
      clients: toText(w?.active_clients ?? null),
      revenue: toText(w?.recurring_revenue ?? null),
      note: w?.note ?? "",
    };
  };
  const [form, setForm] = useState(() => blank(thisWeek));
  const { message, isPending, run } = useRunner();
  const a = activity[form.week];

  return (
    <section className={card}>
      <h2 className={h2}>Weekly log</h2>
      <p className="mt-1 text-sm text-secondary-label">
        Enter your numbers on the same day each week. Leads contacted, consults booked and sign-ons come from your leads,
        so there&rsquo;s nothing to type for those.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="bh-week" className={labelClass}>
            Week starting
          </label>
          <select
            id="bh-week"
            value={form.week}
            onChange={(e) => setForm(blank(e.target.value))}
            className={input}
          >
            {recentWeeks.map((w) => (
              <option key={w} value={w}>
                Mon {weekLabel(w)}
                {byWeek.has(w) ? " (logged)" : ""}
              </option>
            ))}
          </select>
          {a && (
            <p className="mt-1 text-xs text-secondary-label">
              From your leads that week: {a.contacted} contacted, {a.booked} booked, {a.signedOn} signed on.
            </p>
          )}
        </div>
        <NumberField
          id="bh-sales"
          label="Consults that reached a sales chat"
          value={form.sales}
          onChange={(v) => setForm({ ...form, sales: v })}
          hint={a ? `The portal has ${a.attended} marked Attended that week.` : undefined}
        />
        <NumberField
          id="bh-sessions"
          label="Paid sessions delivered"
          value={form.sessions}
          onChange={(v) => setForm({ ...form, sessions: v })}
        />
        <NumberField
          id="bh-clients"
          label="Active paying clients"
          value={form.clients}
          onChange={(v) => setForm({ ...form, clients: v })}
        />
        <NumberField
          id="bh-revenue"
          label="Recurring revenue ($)"
          value={form.revenue}
          step="0.01"
          onChange={(v) => setForm({ ...form, revenue: v })}
          hint="What came in this week from ongoing clients, however you charge."
        />
        <div>
          <label htmlFor="bh-note" className={labelClass}>
            Notes <span className="font-normal text-secondary-label">(optional)</span>
          </label>
          <input
            id="bh-note"
            value={form.note}
            maxLength={2000}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className={input}
          />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isPending}
          className={primary}
          onClick={() =>
            run(
              () =>
                saveWeek({
                  week_start: form.week,
                  sales_chats: toNum(form.sales),
                  paid_sessions: toNum(form.sessions),
                  active_clients: toNum(form.clients),
                  recurring_revenue: toNum(form.revenue),
                  note: form.note,
                }),
              "Week saved.",
            )
          }
        >
          {isPending ? "Saving..." : "Save week"}
        </button>
        {byWeek.has(form.week) && (
          <button
            type="button"
            disabled={isPending}
            className={secondary}
            onClick={() =>
              run(() => deleteWeek(form.week), "Week deleted.", () =>
                setForm({ week: form.week, sales: "", sessions: "", clients: "", revenue: "", note: "" }),
              )
            }
          >
            Delete this week
          </button>
        )}
      </div>
      <Message message={message} />

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="text-left text-xs font-semibold uppercase tracking-wide text-secondary-label">
              <th className="px-3 py-2">Week</th>
              <th className="px-3 py-2">Contacted</th>
              <th className="px-3 py-2">Booked</th>
              <th className="px-3 py-2">Sales chats</th>
              <th className="px-3 py-2">Sign-ons</th>
              <th className="px-3 py-2">Sessions</th>
              <th className="px-3 py-2">Clients</th>
              <th className="px-3 py-2">Per client</th>
              <th className="px-3 py-2">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {recentWeeks.map((week) => {
              const w = byWeek.get(week);
              const act = activity[week];
              const spc = sessionsPerClient(w?.paid_sessions ?? null, w?.active_clients ?? null);
              const cell = "px-3 py-2 tabular-nums text-foreground";
              const dash = (v: number | null | undefined) => (v === null || v === undefined ? "" : v);
              return (
                <tr key={week} className="border-t border-black/5">
                  <td className="px-3 py-2 font-medium text-foreground">{weekLabel(week)}</td>
                  <td className={cell}>{act?.contacted ?? 0}</td>
                  <td className={cell}>{act?.booked ?? 0}</td>
                  <td className={cell}>{dash(w?.sales_chats)}</td>
                  <td className={cell}>{act?.signedOn ?? 0}</td>
                  <td className={cell}>{dash(w?.paid_sessions)}</td>
                  <td className={cell}>{dash(w?.active_clients)}</td>
                  <td className={cell}>{spc === null ? "" : (Math.round(spc * 10) / 10).toString()}</td>
                  <td className={cell}>{w?.recurring_revenue === null || !w ? "" : `$${w.recurring_revenue}`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MonthlyLog({ months, thisMonth }: { months: HealthMonth[]; thisMonth: string }) {
  const byMonth = new Map(months.map((m) => [m.month_start, m]));
  const blank = (month: string) => {
    const m = byMonth.get(month);
    return {
      month,
      atStart: toText(m?.clients_at_start ?? null),
      added: toText(m?.new_clients ?? null),
      lost: toText(m?.clients_lost ?? null),
      referrals: toText(m?.referrals ?? null),
      note: m?.note ?? "",
    };
  };
  const [form, setForm] = useState(() => blank(thisMonth));
  const { message, isPending, run } = useRunner();

  return (
    <section className={card}>
      <h2 className={h2}>Monthly log</h2>
      <p className="mt-1 text-sm text-secondary-label">
        Fill this in at the end of each month. Note the why behind every cancellation: the reason is where the lesson is.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="bh-month" className={labelClass}>
            Month
          </label>
          <input
            id="bh-month"
            type="month"
            value={form.month.slice(0, 7)}
            max={thisMonth.slice(0, 7)}
            onChange={(e) => e.target.value && setForm(blank(`${e.target.value}-01`))}
            className={input}
          />
        </div>
        <NumberField
          id="bh-atstart"
          label="Active clients at the start"
          value={form.atStart}
          onChange={(v) => setForm({ ...form, atStart: v })}
        />
        <NumberField id="bh-new" label="New clients" value={form.added} onChange={(v) => setForm({ ...form, added: v })} />
        <NumberField id="bh-lost" label="Clients lost" value={form.lost} onChange={(v) => setForm({ ...form, lost: v })} />
        <NumberField
          id="bh-referrals"
          label="Referrals received"
          value={form.referrals}
          onChange={(v) => setForm({ ...form, referrals: v })}
        />
        <div>
          <label htmlFor="bh-mnote" className={labelClass}>
            Why people left <span className="font-normal text-secondary-label">(optional)</span>
          </label>
          <input
            id="bh-mnote"
            value={form.note}
            maxLength={2000}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className={input}
          />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isPending}
          className={primary}
          onClick={() =>
            run(
              () =>
                saveMonth({
                  month_start: form.month,
                  clients_at_start: toNum(form.atStart),
                  new_clients: toNum(form.added),
                  clients_lost: toNum(form.lost),
                  referrals: toNum(form.referrals),
                  note: form.note,
                }),
              "Month saved.",
            )
          }
        >
          {isPending ? "Saving..." : "Save month"}
        </button>
        {byMonth.has(form.month) && (
          <button
            type="button"
            disabled={isPending}
            className={secondary}
            onClick={() => run(() => deleteMonth(form.month), "Month deleted.")}
          >
            Delete this month
          </button>
        )}
      </div>
      <Message message={message} />

      {months.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-secondary-label">
                <th className="px-3 py-2">Month</th>
                <th className="px-3 py-2">At start</th>
                <th className="px-3 py-2">New</th>
                <th className="px-3 py-2">Lost</th>
                <th className="px-3 py-2">Churn</th>
                <th className="px-3 py-2">Net</th>
                <th className="px-3 py-2">Referrals</th>
                <th className="px-3 py-2">Why people left</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => {
                const churn = churnRate(m.clients_lost, m.clients_at_start);
                const cell = "px-3 py-2 tabular-nums text-foreground";
                return (
                  <tr key={m.month_start} className="border-t border-black/5">
                    <td className="px-3 py-2 font-medium text-foreground">{monthLabel(m.month_start)}</td>
                    <td className={cell}>{m.clients_at_start ?? ""}</td>
                    <td className={cell}>{m.new_clients ?? ""}</td>
                    <td className={cell}>{m.clients_lost ?? ""}</td>
                    <td className={cell}>{churn === null ? "" : `${Math.round(churn * 1000) / 10}%`}</td>
                    <td className={cell}>{netChange(m) ?? ""}</td>
                    <td className={cell}>{m.referrals ?? ""}</td>
                    <td className="px-3 py-2 text-secondary-label">{m.note ?? ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// Which targets the form edits, and how. Rates are shown as percentages.
const TARGET_FIELDS: { key: keyof HealthTargets; label: string; percent?: boolean; step?: string }[] = [
  { key: "leads_contacted", label: "Leads contacted a week" },
  { key: "booking_rate", label: "Contacted to booked (%)", percent: true },
  { key: "sign_on_rate", label: "Booked to signed on (%)", percent: true },
  { key: "sign_ons", label: "Sign-ons a week" },
  { key: "paid_sessions", label: "Paid sessions a week" },
  { key: "active_clients", label: "Active paying clients" },
  { key: "sessions_per_client", label: "Sessions per client a week", step: "0.1" },
  { key: "recurring_revenue", label: "Recurring revenue a week ($)", step: "0.01" },
  { key: "max_churn", label: "Highest monthly churn (%)", percent: true },
  { key: "average_stay_months", label: "Average stay (months)" },
  { key: "referrals", label: "Referrals a month" },
];

function Targets({ targets, hasSavedTargets }: { targets: HealthTargets; hasSavedTargets: boolean }) {
  const initial = () =>
    Object.fromEntries(
      TARGET_FIELDS.map(({ key, percent }) => {
        const v = targets[key];
        return [key, v === null ? "" : percent ? String(Math.round(v * 1000) / 10) : String(v)];
      }),
    ) as Record<keyof HealthTargets, string>;
  const [form, setForm] = useState(initial);
  const { message, isPending, run } = useRunner();

  return (
    <section className={card}>
      <h2 className={h2}>Your targets</h2>
      <p className="mt-1 text-sm text-secondary-label">
        {hasSavedTargets
          ? "These are your own targets. Change them whenever your business does."
          : "These start as the tracker's rough starting points, not rules. Change them to suit you and your business. Revenue is left blank because it depends on what you charge, which is your call."}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TARGET_FIELDS.map(({ key, label, step }) => (
          <NumberField
            key={key}
            id={`bh-t-${key}`}
            label={label}
            value={form[key]}
            step={step ?? "1"}
            onChange={(v) => setForm({ ...form, [key]: v })}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isPending}
          className={primary}
          onClick={() =>
            run(
              () =>
                saveTargets(
                  Object.fromEntries(
                    TARGET_FIELDS.map(({ key, percent }) => {
                      const n = toNum(form[key]);
                      return [key, n === null ? null : percent ? n / 100 : n];
                    }),
                  ) as unknown as HealthTargets,
                ),
              "Targets saved.",
            )
          }
        >
          {isPending ? "Saving..." : "Save targets"}
        </button>
        {hasSavedTargets && (
          <button
            type="button"
            disabled={isPending}
            className={secondary}
            onClick={() => run(() => resetTargets(), "Back to the starting points.")}
          >
            Reset to the starting points
          </button>
        )}
      </div>
      <Message message={message} />
    </section>
  );
}

function YourData() {
  const [confirm, setConfirm] = useState("");
  const { message, isPending, run } = useRunner();
  return (
    <section className={card}>
      <h2 className={h2}>Your data</h2>
      <p className="mt-1 text-sm text-secondary-label">
        Only you can see your business health in the portal. The PT Manager can&rsquo;t, and there&rsquo;s no setting
        that changes that. Like any app, the system administrator has technical access to the database, but your
        dashboard is never viewed. If you want to share something, show it from your own login.
      </p>
      <p className="mt-2 text-sm text-secondary-label">
        It&rsquo;s yours. Download it any time as a spreadsheet. If you&rsquo;re leaving, download it first, then delete
        it. Deleting removes your weekly log, monthly log and targets for good. Your leads aren&rsquo;t affected.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href="/admin/business-health/export?kind=weekly" className={secondary}>
          Download weekly log (CSV)
        </a>
        <a href="/admin/business-health/export?kind=monthly" className={secondary}>
          Download monthly log (CSV)
        </a>
      </div>
      <div className="mt-6 max-w-sm">
        <label htmlFor="bh-delete" className={labelClass}>
          Type DELETE to remove everything
        </label>
        <input id="bh-delete" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
        <button
          type="button"
          disabled={isPending || confirm.trim().toUpperCase() !== "DELETE"}
          className="press mt-3 rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          onClick={() =>
            run(() => deleteAllBusinessHealth(confirm), "Everything's deleted.", () => setConfirm(""))
          }
        >
          Delete my business health data
        </button>
        <Message message={message} />
      </div>
    </section>
  );
}

export default function BusinessHealthLogs({
  weeks,
  months,
  targets,
  hasSavedTargets,
  recentWeeks,
  activity,
  thisWeek,
  thisMonth,
}: {
  weeks: HealthWeek[];
  months: HealthMonth[];
  targets: HealthTargets;
  hasSavedTargets: boolean;
  recentWeeks: string[];
  activity: Record<string, WeekActivity>;
  thisWeek: string;
  thisMonth: string;
}) {
  return (
    <div className="mt-8 flex flex-col gap-6">
      <WeeklyLog weeks={weeks} recentWeeks={recentWeeks} activity={activity} thisWeek={thisWeek} />
      <MonthlyLog months={months} thisMonth={thisMonth} />
      {/* Keyed so a reset (saved targets gone) remounts the form with the defaults. */}
      <Targets key={hasSavedTargets ? "saved" : "defaults"} targets={targets} hasSavedTargets={hasSavedTargets} />
      <YourData />
    </div>
  );
}
