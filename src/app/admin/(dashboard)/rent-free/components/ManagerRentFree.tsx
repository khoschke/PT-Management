"use client";

import { useState, useTransition } from "react";
import {
  RENT_FREE_STATUS_LABELS,
  addDays,
  dayLabel,
  isMonday,
  rentFreeBalance,
  weekLabel,
  type RentFreeAllowance,
  type RentFreeRequest,
} from "@/lib/rentFree";
import {
  decideRentFreeRequest,
  logRentFreeWeek,
  managerWithdrawRentFreeWeek,
  setRentFreeAllowance,
} from "../actions";
import { BalanceTiles, StatusPill, card } from "./shared";

type Trainer = { id: string; name: string };
type Run = (fn: () => Promise<{ ok: boolean; message?: string }>, success: string, after?: () => void) => void;

const input =
  "rounded-xl border-none bg-surface px-3 py-2 text-sm text-foreground outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-foreground";
const smallButton =
  "press rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-foreground ring-1 ring-black/10 disabled:opacity-50";
const darkButton = "press rounded-full bg-foreground px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40";

export default function ManagerRentFree({
  trainers,
  allowances,
  requests,
  today,
}: {
  trainers: Trainer[];
  allowances: RentFreeAllowance[];
  requests: RentFreeRequest[];
  today: string;
}) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const run: Run = (fn, success, after) => {
    setMessage(null);
    startTransition(async () => {
      const result = await fn();
      setMessage(result.ok ? { ok: true, text: success } : { ok: false, text: result.message ?? "Something went wrong." });
      if (result.ok) after?.();
    });
  };

  const nameOf = new Map(trainers.map((t) => [t.id, t.name]));
  const allowanceOf = new Map(allowances.map((a) => [a.trainer_id, a]));
  const requestsOf = (id: string) => requests.filter((r) => r.trainer_id === id);
  const pending = requests.filter((r) => r.status === "pending").sort((a, b) => a.week_start.localeCompare(b.week_start));
  const log = requests.filter((r) => r.status !== "pending");

  return (
    <div className="mt-6 flex flex-col gap-6">
      {message && (
        <p role="status" className={`rounded-xl px-3 py-2 text-sm font-medium ${message.ok ? "bg-green-100 text-green-800" : "bg-red-50 text-red-700"}`}>
          {message.text}
        </p>
      )}

      <section className={card}>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">
          Waiting on you {pending.length > 0 && <span className="text-foreground">({pending.length})</span>}
        </h2>
        {pending.length === 0 ? (
          <p className="mt-2 text-sm text-secondary-label">No requests to decide.</p>
        ) : (
          <ul className="mt-2 divide-y divide-black/5">
            {pending.map((r) => (
              <PendingRow
                key={r.id}
                request={r}
                trainerName={nameOf.get(r.trainer_id) ?? "Former trainer"}
                allowance={allowanceOf.get(r.trainer_id) ?? null}
                trainerRequests={requestsOf(r.trainer_id)}
                today={today}
                isPending={isPending}
                run={run}
              />
            ))}
          </ul>
        )}
      </section>

      <section className={card}>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">Trainers</h2>
        <div className="mt-2 divide-y divide-black/5">
          {trainers.map((t) => (
            <TrainerRow
              key={t.id}
              trainer={t}
              allowance={allowanceOf.get(t.id) ?? null}
              trainerRequests={requestsOf(t.id)}
              today={today}
              isPending={isPending}
              run={run}
            />
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">Log</h2>
        {log.length === 0 ? (
          <p className="mt-2 text-sm text-secondary-label">Nothing yet.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-secondary-label">
                  <th className="px-2 py-2 font-semibold">Trainer</th>
                  <th className="px-2 py-2 font-semibold">Week</th>
                  <th className="px-2 py-2 font-semibold">Status</th>
                  <th className="px-2 py-2 font-semibold">Notes</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {log.map((r) => (
                  <tr key={r.id} className="border-t border-black/5 align-top">
                    <td className="px-2 py-2.5 font-medium text-foreground">{nameOf.get(r.trainer_id) ?? "Former trainer"}</td>
                    <td className="px-2 py-2.5 text-foreground">{weekLabel(r.week_start)}</td>
                    <td className="px-2 py-2.5">
                      <StatusPill status={r.status} label={RENT_FREE_STATUS_LABELS[r.status]} />
                    </td>
                    <td className="px-2 py-2.5 text-xs text-secondary-label">
                      {r.trainer_note && <div>Trainer: {r.trainer_note}</div>}
                      {r.manager_note && <div>You: {r.manager_note}</div>}
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      {r.status === "approved" && r.week_start > today && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            if (window.confirm(`Withdraw ${weekLabel(r.week_start)} for ${nameOf.get(r.trainer_id) ?? "this trainer"}? It goes back in their balance. They aren't emailed.`)) {
                              run(() => managerWithdrawRentFreeWeek(r.id), "Withdrawn.");
                            }
                          }}
                          className={smallButton}
                        >
                          Withdraw
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function PendingRow({
  request,
  trainerName,
  allowance,
  trainerRequests,
  today,
  isPending,
  run,
}: {
  request: RentFreeRequest;
  trainerName: string;
  allowance: RentFreeAllowance | null;
  trainerRequests: RentFreeRequest[];
  today: string;
  isPending: boolean;
  run: Run;
}) {
  const [note, setNote] = useState("");
  // The balance of the period this week falls in. This request is already held
  // against it, so "left" is what remains if it's approved.
  const b = allowance ? rentFreeBalance(allowance, trainerRequests, today, request.week_start) : null;
  return (
    <li className="py-3">
      <p className="text-sm font-semibold text-foreground">
        {trainerName} <span className="font-normal text-secondary-label">· {weekLabel(request.week_start)}</span>
      </p>
      <p className="mt-0.5 text-xs text-secondary-label">
        {b
          ? `If approved: ${b.left} of ${b.allowance} left in that period (renews ${dayLabel(b.renewsOn)}).`
          : "No allowance set for this trainer."}{" "}
        Asked {new Date(request.requested_at).toLocaleDateString("en-AU", { timeZone: "Australia/Brisbane", day: "numeric", month: "short" })}.
      </p>
      {request.trainer_note && <p className="mt-1.5 text-sm text-foreground">&ldquo;{request.trainer_note}&rdquo;</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          placeholder="Note to the trainer (optional)"
          aria-label={`Note to ${trainerName}`}
          className={`${input} min-w-0 flex-1`}
        />
        <button type="button" disabled={isPending} onClick={() => run(() => decideRentFreeRequest(request.id, true, note), `Approved. ${trainerName} has been emailed.`)} className={darkButton}>
          Approve
        </button>
        <button type="button" disabled={isPending} onClick={() => run(() => decideRentFreeRequest(request.id, false, note), `Declined. ${trainerName} has been emailed.`)} className={smallButton}>
          Decline
        </button>
      </div>
    </li>
  );
}

function TrainerRow({
  trainer,
  allowance,
  trainerRequests,
  today,
  isPending,
  run,
}: {
  trainer: Trainer;
  allowance: RentFreeAllowance | null;
  trainerRequests: RentFreeRequest[];
  today: string;
  isPending: boolean;
  run: Run;
}) {
  const [editing, setEditing] = useState(false);
  const [weeks, setWeeks] = useState(String(allowance?.weeks_per_period ?? ""));
  const [anchor, setAnchor] = useState(allowance?.period_anchor ?? "");
  const [logging, setLogging] = useState(false);
  const [logWeek, setLogWeek] = useState("");
  const [logNote, setLogNote] = useState("");

  const balance = allowance ? rentFreeBalance(allowance, trainerRequests, today) : null;
  const logWeekProblem = logWeek && !isMonday(logWeek) ? `That's not a Monday. The week starting ${weekLabel(mondayBefore(logWeek))}?` : null;

  return (
    <div className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-foreground">{trainer.name}</p>
          <p className="text-xs text-secondary-label">
            {allowance && balance
              ? `${allowance.weeks_per_period} week${allowance.weeks_per_period === 1 ? "" : "s"} a period · renews ${dayLabel(balance.renewsOn)}`
              : "Not set up yet: they can't request a week until you add their allowance."}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setEditing((v) => !v)} className={smallButton}>
            {allowance ? "Edit allowance" : "Set allowance"}
          </button>
          {allowance && (
            <button type="button" onClick={() => setLogging((v) => !v)} className={smallButton}>
              Log a week
            </button>
          )}
        </div>
      </div>

      {balance && <BalanceTiles balance={balance} />}

      {editing && (
        <div className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl bg-fill p-3">
          <label className="text-xs font-medium text-foreground">
            Weeks each period
            <input type="number" min={0} max={52} step={1} value={weeks} onChange={(e) => setWeeks(e.target.value)} className={`${input} mt-1 block w-24`} />
          </label>
          <label className="text-xs font-medium text-foreground">
            Period runs from
            <input type="date" value={anchor} onChange={(e) => setAnchor(e.target.value)} className={`${input} mt-1 block`} />
          </label>
          <button
            type="button"
            disabled={isPending || weeks === "" || !anchor}
            onClick={() => run(() => setRentFreeAllowance(trainer.id, Number(weeks), anchor), `Saved ${trainer.name}'s allowance.`, () => setEditing(false))}
            className={darkButton}
          >
            Save
          </button>
          <p className="basis-full text-xs text-secondary-label">
            Use what their agreement says. The period renews on this date every year (their start date is the usual
            choice).
          </p>
        </div>
      )}

      {logging && (
        <div className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl bg-fill p-3">
          <label className="text-xs font-medium text-foreground">
            Week starting (a Monday)
            <input type="date" value={logWeek} onChange={(e) => setLogWeek(e.target.value)} className={`${input} mt-1 block`} />
          </label>
          <label className="min-w-0 flex-1 text-xs font-medium text-foreground">
            Note (optional)
            <input value={logNote} onChange={(e) => setLogNote(e.target.value)} maxLength={1000} placeholder="Asked in person" className={`${input} mt-1 block w-full`} />
          </label>
          <button
            type="button"
            disabled={isPending || !logWeek || !!logWeekProblem}
            onClick={() =>
              run(() => logRentFreeWeek(trainer.id, logWeek, logNote), `Logged ${weekLabel(logWeek)} for ${trainer.name}.`, () => {
                setLogging(false);
                setLogWeek("");
                setLogNote("");
              })
            }
            className={darkButton}
          >
            Log as approved
          </button>
          {logWeekProblem && <p className="basis-full text-xs text-red-700">{logWeekProblem}</p>}
          <p className="basis-full text-xs text-secondary-label">
            For a week agreed outside the portal. It&rsquo;s logged as approved, and the trainer isn&rsquo;t emailed.
          </p>
        </div>
      )}
    </div>
  );
}

function mondayBefore(day: string): string {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((dow + 6) % 7));
}
