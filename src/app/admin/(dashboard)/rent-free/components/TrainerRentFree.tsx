"use client";

import { useState, useTransition } from "react";
import {
  RENT_FREE_STATUS_LABELS,
  dayLabel,
  earliestRequestable,
  rentFreeBalance,
  requestProblem,
  upcomingMondays,
  weekLabel,
  type RentFreeAdjustment,
  type RentFreeAllowance,
  type RentFreeRequest,
  type RentFreeSettings,
} from "@/lib/rentFree";
import { requestRentFreeWeek, withdrawRentFreeRequest } from "../actions";
import { BalanceTiles, StatusPill, card } from "./shared";

// How far ahead the week picker reaches. The database allows up to two years;
// a year of Mondays is plenty to choose from.
const WEEKS_AHEAD = 52;

export default function TrainerRentFree({
  settings,
  allowance,
  adjustments,
  requests,
  today,
}: {
  settings: RentFreeSettings | null;
  allowance: RentFreeAllowance | null;
  adjustments: RentFreeAdjustment[];
  requests: RentFreeRequest[];
  today: string;
}) {
  const [week, setWeek] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();

  function run(
    fn: () => Promise<{ ok: boolean; message?: string }>,
    success: string,
  ) {
    setMessage(null);
    startTransition(async () => {
      const result = await fn();
      setMessage(
        result.ok
          ? { ok: true, text: success }
          : { ok: false, text: result.message ?? "Something went wrong." },
      );
      if (result.ok) {
        setWeek("");
        setNote("");
      }
    });
  }

  const balance = allowance
    ? rentFreeBalance(settings, allowance, adjustments, requests, today)
    : null;
  if (!allowance || !balance) {
    return (
      <section className={`${card} mt-6`}>
        <p className="text-sm text-foreground">
          Your rent-free weeks haven&rsquo;t been set up in the portal yet. Ask
          the PT Manager to add them, then you can request a week here.
        </p>
      </section>
    );
  }

  const problem = week
    ? requestProblem(settings, allowance, adjustments, requests, week, today)
    : null;
  const earliest = earliestRequestable(settings, allowance, today);
  const notice = settings?.notice_weeks ?? 0;
  const thisPeriodAdjustments = adjustments.filter(
    (a) => a.period_start === balance.periodStart,
  );
  const upcoming = requests.filter(
    (r) =>
      r.week_start > today &&
      (r.status === "pending" || r.status === "approved"),
  );
  const history = requests.filter((r) => !upcoming.includes(r));

  return (
    <div className="mt-6 flex flex-col gap-6">
      <section className={card}>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">
          This period
        </h2>
        <p className="mt-1 text-sm text-secondary-label">
          {dayLabel(balance.periodStart)} to the day before{" "}
          {dayLabel(balance.renewsOn)}. Renews on{" "}
          <span className="font-semibold text-foreground">
            {dayLabel(balance.renewsOn)}
          </span>
          , and unused weeks don&rsquo;t carry over.
        </p>
        <BalanceTiles balance={balance} />
        {(balance.source === "ongoing" || thisPeriodAdjustments.length > 0) && (
          <ul className="mt-3 space-y-1 text-xs text-secondary-label">
            {balance.source === "ongoing" && (
              <li>
                The PT Manager has set your weeks to{" "}
                {allowance.weeks_per_period} each period.
              </li>
            )}
            {thisPeriodAdjustments.map((a) => (
              <li key={a.id}>
                {a.weeks_delta > 0 ? `+${a.weeks_delta}` : a.weeks_delta} week
                {Math.abs(a.weeks_delta) === 1 ? "" : "s"} this period only:{" "}
                {a.reason}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card}>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">
          Ask for a week
        </h2>
        {allowance.on_hold ? (
          <p className="mt-2 text-sm text-foreground">
            Rent-free weeks are on hold for you at the moment. Talk to the PT
            Manager.
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-secondary-label">
              {notice > 0
                ? `Requests need at least ${notice} week${notice === 1 ? "" : "s"}' notice. `
                : ""}
              The earliest week you can ask for starts {dayLabel(earliest)}.
            </p>
            <label
              htmlFor="rf-week"
              className="mt-3 block text-sm font-medium text-foreground"
            >
              Which week?
            </label>
            <select
              id="rf-week"
              value={week}
              onChange={(e) => setWeek(e.target.value)}
              className="mt-1.5 w-full max-w-sm rounded-xl border-none bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-foreground"
            >
              <option value="">Pick a week</option>
              {upcomingMondays(today, WEEKS_AHEAD, earliest).map((m) => {
                const taken = requests.some(
                  (r) =>
                    r.week_start === m &&
                    (r.status === "pending" || r.status === "approved"),
                );
                return (
                  <option key={m} value={m} disabled={taken}>
                    {weekLabel(m)}
                    {taken ? " (already asked)" : ""}
                  </option>
                );
              })}
            </select>
            <label
              htmlFor="rf-note"
              className="mt-3 block text-sm font-medium text-foreground"
            >
              Anything the PT Manager should know?{" "}
              <span className="font-normal text-secondary-label">
                (optional)
              </span>
            </label>
            <textarea
              id="rf-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={2}
              placeholder="Holiday, study block, family stuff..."
              className="mt-1.5 w-full rounded-xl border-none bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-foreground"
            />
            {problem && <p className="mt-2 text-sm text-red-700">{problem}</p>}
            <button
              type="button"
              disabled={isPending || !week || !!problem}
              onClick={() =>
                run(
                  () => requestRentFreeWeek(week, note),
                  "Request sent. The PT Manager has been emailed.",
                )
              }
              className="press mt-3 rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
            >
              {isPending ? "Sending..." : "Send request"}
            </button>
            {message && (
              <p
                role="status"
                className={`mt-3 rounded-xl px-3 py-2 text-sm font-medium ${message.ok ? "bg-green-100 text-green-800" : "bg-red-50 text-red-700"}`}
              >
                {message.text}
              </p>
            )}
          </>
        )}
      </section>

      <RequestList
        title="Coming up"
        empty="Nothing booked or waiting."
        rows={upcoming}
        action={(r) => (
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              const ok = window.confirm(
                r.status === "approved"
                  ? `Give back ${weekLabel(r.week_start)}? Rent applies to that week as normal, and the PT Manager is emailed.`
                  : `Withdraw your request for ${weekLabel(r.week_start)}?`,
              );
              if (ok)
                run(
                  () => withdrawRentFreeRequest(r.id),
                  "Withdrawn. The week is back in your balance.",
                );
            }}
            className="press rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-foreground ring-1 ring-black/10 disabled:opacity-50"
          >
            Withdraw
          </button>
        )}
      />
      <RequestList
        title="History"
        empty="No past requests yet."
        rows={history}
      />
    </div>
  );
}

function RequestList({
  title,
  empty,
  rows,
  action,
}: {
  title: string;
  empty: string;
  rows: RentFreeRequest[];
  action?: (r: RentFreeRequest) => React.ReactNode;
}) {
  return (
    <section className={card}>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">
        {title}
      </h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-secondary-label">{empty}</p>
      ) : (
        <ul className="mt-2 divide-y divide-black/5">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-start justify-between gap-2 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {weekLabel(r.week_start)}
                </p>
                <div className="mt-1">
                  <StatusPill
                    status={r.status}
                    label={RENT_FREE_STATUS_LABELS[r.status]}
                  />
                </div>
                {r.trainer_note && (
                  <p className="mt-1.5 text-xs text-secondary-label">
                    Your note: {r.trainer_note}
                  </p>
                )}
                {r.manager_note && (
                  <p className="mt-1 text-xs text-secondary-label">
                    PT Manager: {r.manager_note}
                  </p>
                )}
              </div>
              {action?.(r)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
