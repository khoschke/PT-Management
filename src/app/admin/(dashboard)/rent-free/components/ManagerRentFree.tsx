"use client";

import { useState, useTransition } from "react";
import {
  RENT_FREE_STATUS_LABELS,
  EARLIEST_RENT_FREE_DATE,
  addDays,
  dayLabel,
  isMonday,
  latestRentFreeDate,
  rentFreeBalance,
  weekLabel,
  type RentFreeAdjustment,
  type RentFreeAllowance,
  type RentFreeRequest,
  type RentFreeSettings,
} from "@/lib/rentFree";
import {
  addRentFreeOnceOff,
  decideRentFreeRequest,
  logRentFreeWeek,
  managerWithdrawRentFreeWeek,
  removeRentFreeOnceOff,
  saveRentFreeStandard,
  setRentFreeCommencement,
  setRentFreeHold,
  setRentFreeOngoing,
} from "../actions";
import { BalanceTiles, StatusPill, card } from "./shared";

type Trainer = { id: string; name: string };
type Run = (
  fn: () => Promise<{ ok: boolean; message?: string }>,
  success: string,
  after?: () => void,
) => void;

const input =
  "rounded-xl border-none bg-surface px-3 py-2 text-sm text-foreground outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-foreground";
const smallButton =
  "press rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-foreground ring-1 ring-black/10 disabled:opacity-50";
const darkButton =
  "press rounded-full bg-foreground px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40";

export default function ManagerRentFree({
  trainers,
  settings,
  allowances,
  adjustments,
  requests,
  setupStart,
  today,
}: {
  trainers: Trainer[];
  settings: RentFreeSettings | null;
  allowances: RentFreeAllowance[];
  adjustments: RentFreeAdjustment[];
  requests: RentFreeRequest[];
  /** Start dates from the Setup checklist, to pre-fill a commencement date. */
  setupStart: Record<string, string>;
  today: string;
}) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();

  const run: Run = (fn, success, after) => {
    setMessage(null);
    startTransition(async () => {
      const result = await fn();
      setMessage(
        result.ok
          ? { ok: true, text: success }
          : { ok: false, text: result.message ?? "Something went wrong." },
      );
      if (result.ok) after?.();
    });
  };

  const nameOf = new Map(trainers.map((t) => [t.id, t.name]));
  const allowanceOf = new Map(allowances.map((a) => [a.trainer_id, a]));
  const requestsOf = (id: string) =>
    requests.filter((r) => r.trainer_id === id);
  const adjustmentsOf = (id: string) =>
    adjustments.filter((a) => a.trainer_id === id);
  const pending = requests
    .filter((r) => r.status === "pending")
    .sort((a, b) => a.week_start.localeCompare(b.week_start));
  const log = requests.filter((r) => r.status !== "pending");

  return (
    <div className="mt-6 flex flex-col gap-6">
      {message && (
        <p
          role="status"
          className={`rounded-xl px-3 py-2 text-sm font-medium ${message.ok ? "bg-green-100 text-green-800" : "bg-red-50 text-red-700"}`}
        >
          {message.text}
        </p>
      )}

      <StandardRule settings={settings} isPending={isPending} run={run} />

      <section className={card}>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">
          Waiting on you{" "}
          {pending.length > 0 && (
            <span className="text-foreground">({pending.length})</span>
          )}
        </h2>
        {pending.length === 0 ? (
          <p className="mt-2 text-sm text-secondary-label">
            No requests to decide.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-black/5">
            {pending.map((r) => (
              <PendingRow
                key={r.id}
                request={r}
                trainerName={nameOf.get(r.trainer_id) ?? "Former trainer"}
                settings={settings}
                allowance={allowanceOf.get(r.trainer_id) ?? null}
                trainerAdjustments={adjustmentsOf(r.trainer_id)}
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
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">
          Trainers
        </h2>
        <div className="mt-2 divide-y divide-black/5">
          {trainers.map((t) => (
            <TrainerRow
              key={t.id}
              trainer={t}
              settings={settings}
              allowance={allowanceOf.get(t.id) ?? null}
              trainerAdjustments={adjustmentsOf(t.id)}
              trainerRequests={requestsOf(t.id)}
              suggestedStart={setupStart[t.id] ?? ""}
              today={today}
              isPending={isPending}
              run={run}
            />
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">
          Log
        </h2>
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
                    <td className="px-2 py-2.5 font-medium text-foreground">
                      {nameOf.get(r.trainer_id) ?? "Former trainer"}
                    </td>
                    <td className="px-2 py-2.5 text-foreground">
                      {weekLabel(r.week_start)}
                    </td>
                    <td className="px-2 py-2.5">
                      <StatusPill
                        status={r.status}
                        label={RENT_FREE_STATUS_LABELS[r.status]}
                      />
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
                            if (
                              window.confirm(
                                `Withdraw ${weekLabel(r.week_start)} for ${nameOf.get(r.trainer_id) ?? "this trainer"}? It goes back in their balance. They aren't emailed.`,
                              )
                            ) {
                              run(
                                () => managerWithdrawRentFreeWeek(r.id),
                                "Withdrawn.",
                              );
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
  settings,
  allowance,
  trainerAdjustments,
  trainerRequests,
  today,
  isPending,
  run,
}: {
  request: RentFreeRequest;
  trainerName: string;
  settings: RentFreeSettings | null;
  allowance: RentFreeAllowance | null;
  trainerAdjustments: RentFreeAdjustment[];
  trainerRequests: RentFreeRequest[];
  today: string;
  isPending: boolean;
  run: Run;
}) {
  const [note, setNote] = useState("");
  // The balance of the period this week falls in. This request is already held
  // against it, so "left" is what remains if it's approved.
  const b = allowance
    ? rentFreeBalance(
        settings,
        allowance,
        trainerAdjustments,
        trainerRequests,
        today,
        request.week_start,
      )
    : null;
  return (
    <li className="py-3">
      <p className="text-sm font-semibold text-foreground">
        {trainerName}{" "}
        <span className="font-normal text-secondary-label">
          · {weekLabel(request.week_start)}
        </span>
      </p>
      <p className="mt-0.5 text-xs text-secondary-label">
        {b
          ? `If approved: ${b.left} of ${b.allowance} left in that period (renews ${dayLabel(b.renewsOn)}).`
          : "This trainer isn't set up yet."}{" "}
        Asked{" "}
        {new Date(request.requested_at).toLocaleDateString("en-AU", {
          timeZone: "Australia/Brisbane",
          day: "numeric",
          month: "short",
        })}
        .
      </p>
      {request.trainer_note && (
        <p className="mt-1.5 text-sm text-foreground">
          &ldquo;{request.trainer_note}&rdquo;
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          placeholder="Note to the trainer (optional)"
          aria-label={`Note to ${trainerName}`}
          className={`${input} min-w-0 flex-1`}
        />
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            run(
              () => decideRentFreeRequest(request.id, true, note),
              `Approved. ${trainerName} has been emailed.`,
            )
          }
          className={darkButton}
        >
          Approve
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            run(
              () => decideRentFreeRequest(request.id, false, note),
              `Declined. ${trainerName} has been emailed.`,
            )
          }
          className={smallButton}
        >
          Decline
        </button>
      </div>
    </li>
  );
}

// The standard rule. Its figures are typed in here from the PT contract, so
// they live in the database rather than the code (the figure rule).
function StandardRule({
  settings,
  isPending,
  run,
}: {
  settings: RentFreeSettings | null;
  isPending: boolean;
  run: Run;
}) {
  const [editing, setEditing] = useState(!settings);
  const [wait, setWait] = useState(String(settings?.wait_weeks ?? ""));
  const [notice, setNotice] = useState(String(settings?.notice_weeks ?? ""));
  const [years, setYears] = useState<string[]>(
    settings?.weeks_by_year.map(String) ?? ["", "", "", ""],
  );

  const valid =
    wait !== "" &&
    notice !== "" &&
    years.length > 0 &&
    years.every((y) => y !== "");
  const yearLabel = (i: number) =>
    i === years.length - 1 ? `Year ${i + 1} onwards` : `Year ${i + 1}`;

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-secondary-label">
          Standard rule
        </h2>
        {settings && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={smallButton}
          >
            Edit
          </button>
        )}
      </div>
      {settings && !editing ? (
        <p className="mt-2 text-sm text-foreground">
          After {settings.wait_weeks} weeks of service, with{" "}
          {settings.notice_weeks} weeks&rsquo; notice:{" "}
          {settings.weeks_by_year
            .map(
              (w, i) =>
                `${w} week${w === 1 ? "" : "s"} in ${i === settings.weeks_by_year.length - 1 ? `year ${i + 1} and every year after` : `year ${i + 1}`}`,
            )
            .join(", ")}
          . Weeks don&rsquo;t carry over and renew on each trainer&rsquo;s
          commencement anniversary.
        </p>
      ) : (
        <div className="mt-3">
          <p className="text-sm text-secondary-label">
            Copy these from clause 5 of the PT contract. Every trainer follows
            this unless you give them an ongoing figure.
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="text-xs font-medium text-foreground">
              Weeks of service first
              <input
                type="number"
                min={0}
                max={104}
                value={wait}
                onChange={(e) => setWait(e.target.value)}
                className={`${input} mt-1 block w-24`}
              />
            </label>
            <label className="text-xs font-medium text-foreground">
              Weeks&rsquo; notice
              <input
                type="number"
                min={0}
                max={52}
                value={notice}
                onChange={(e) => setNotice(e.target.value)}
                className={`${input} mt-1 block w-24`}
              />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            {years.map((y, i) => (
              <label key={i} className="text-xs font-medium text-foreground">
                {yearLabel(i)}
                <input
                  type="number"
                  min={0}
                  max={52}
                  value={y}
                  onChange={(e) =>
                    setYears(
                      years.map((v, j) => (j === i ? e.target.value : v)),
                    )
                  }
                  className={`${input} mt-1 block w-24`}
                />
              </label>
            ))}
            {years.length < 10 && (
              <button
                type="button"
                onClick={() =>
                  setYears([...years, years[years.length - 1] ?? ""])
                }
                className={smallButton}
              >
                Add a year
              </button>
            )}
            {years.length > 1 && (
              <button
                type="button"
                onClick={() => setYears(years.slice(0, -1))}
                className={smallButton}
              >
                Remove last
              </button>
            )}
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={isPending || !valid}
              onClick={() =>
                run(
                  () =>
                    saveRentFreeStandard(
                      Number(wait),
                      Number(notice),
                      years.map(Number),
                    ),
                  "Standard rule saved.",
                  () => setEditing(false),
                )
              }
              className={darkButton}
            >
              Save standard rule
            </button>
            {settings && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className={smallButton}
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

type Panel = "none" | "date" | "adjust" | "hold" | "log";

function TrainerRow({
  trainer,
  settings,
  allowance,
  trainerAdjustments,
  trainerRequests,
  suggestedStart,
  today,
  isPending,
  run,
}: {
  trainer: Trainer;
  settings: RentFreeSettings | null;
  allowance: RentFreeAllowance | null;
  trainerAdjustments: RentFreeAdjustment[];
  trainerRequests: RentFreeRequest[];
  suggestedStart: string;
  today: string;
  isPending: boolean;
  run: Run;
}) {
  const [panel, setPanel] = useState<Panel>("none");
  const [anchor, setAnchor] = useState(
    allowance?.period_anchor ?? suggestedStart,
  );
  const [kind, setKind] = useState<"once" | "ongoing">("once");
  const [delta, setDelta] = useState("1");
  const [reason, setReason] = useState("");
  const [ongoing, setOngoing] = useState(
    String(allowance?.weeks_per_period ?? ""),
  );
  const [holdReason, setHoldReason] = useState(allowance?.on_hold_reason ?? "");
  const [logWeek, setLogWeek] = useState("");
  const [logNote, setLogNote] = useState("");

  const toggle = (p: Panel) => setPanel(panel === p ? "none" : p);
  const close = () => setPanel("none");
  const balance = allowance
    ? rentFreeBalance(
        settings,
        allowance,
        trainerAdjustments,
        trainerRequests,
        today,
      )
    : null;
  const thisPeriod = balance
    ? trainerAdjustments.filter((a) => a.period_start === balance.periodStart)
    : [];
  const logWeekProblem =
    logWeek && !isMonday(logWeek)
      ? `That's not a Monday. The week starting ${weekLabel(mondayBefore(logWeek))}?`
      : null;

  let summary: string;
  if (!allowance)
    summary =
      "Not set up yet: add their commencement date and they'll follow the standard rule.";
  else if (!balance)
    summary = `Commenced ${dayLabel(allowance.period_anchor)}. Set the standard rule above to work out their weeks.`;
  else {
    const source =
      balance.source === "ongoing"
        ? `ongoing ${allowance.weeks_per_period} a period (standard would be ${balance.standard ?? "not set"})`
        : `standard for year ${balance.year}`;
    summary = `Commenced ${dayLabel(allowance.period_anchor)} · year ${balance.year} · ${source} · renews ${dayLabel(balance.renewsOn)}`;
  }

  return (
    <div className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {trainer.name}
            {allowance?.on_hold && (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                On hold
              </span>
            )}
          </p>
          <p className="text-xs text-secondary-label">{summary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => toggle("date")}
            className={smallButton}
          >
            {allowance ? "Commencement date" : "Set up"}
          </button>
          {allowance && (
            <>
              <button
                type="button"
                onClick={() => toggle("adjust")}
                className={smallButton}
              >
                Adjust
              </button>
              <button
                type="button"
                onClick={() => toggle("hold")}
                className={smallButton}
              >
                {allowance.on_hold ? "Lift hold" : "On hold"}
              </button>
              <button
                type="button"
                onClick={() => toggle("log")}
                className={smallButton}
              >
                Log a week
              </button>
            </>
          )}
        </div>
      </div>

      {balance && <BalanceTiles balance={balance} />}

      {thisPeriod.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs text-secondary-label">
          {thisPeriod.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-2">
              <span>
                Once-off{" "}
                {a.weeks_delta > 0 ? `+${a.weeks_delta}` : a.weeks_delta} this
                period: {a.reason}
              </span>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  run(
                    () => removeRentFreeOnceOff(a.id),
                    "Once-off adjustment removed.",
                  )
                }
                className="font-semibold text-foreground underline underline-offset-2 disabled:opacity-50"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {panel === "date" && (
        <div className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl bg-fill p-3">
          <label className="text-xs font-medium text-foreground">
            Commencement date
            <input
              type="date"
              min={EARLIEST_RENT_FREE_DATE}
              max={latestRentFreeDate()}
              value={anchor}
              onChange={(e) => setAnchor(e.target.value)}
              className={`${input} mt-1 block`}
            />
          </label>
          <button
            type="button"
            disabled={isPending || !anchor}
            onClick={() =>
              run(
                () => setRentFreeCommencement(trainer.id, anchor),
                `Saved ${trainer.name}'s commencement date.`,
                close,
              )
            }
            className={darkButton}
          >
            Save
          </button>
          <p className="basis-full text-xs text-secondary-label">
            From Item 3 of their agreement. Their periods renew on this date
            every year.
            {!allowance && suggestedStart
              ? " Filled in from their start date on the Setup checklist."
              : ""}
          </p>
        </div>
      )}

      {panel === "adjust" && (
        <div className="mt-3 rounded-2xl bg-fill p-3">
          <div
            className="flex flex-wrap gap-1.5"
            role="radiogroup"
            aria-label="Kind of adjustment"
          >
            {(
              [
                ["once", "Once-off: this period only"],
                ["ongoing", "Ongoing: every period"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                className={`press rounded-full px-3 py-1.5 text-xs font-semibold ${kind === k ? "bg-foreground text-white" : "bg-surface text-foreground ring-1 ring-black/10"}`}
              >
                {label}
              </button>
            ))}
          </div>

          {kind === "once" ? (
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <label className="text-xs font-medium text-foreground">
                Weeks to add (use -1 to take one off)
                <input
                  type="number"
                  min={-52}
                  max={52}
                  step={1}
                  value={delta}
                  onChange={(e) => setDelta(e.target.value)}
                  className={`${input} mt-1 block w-24`}
                />
              </label>
              <label className="min-w-0 flex-1 text-xs font-medium text-foreground">
                Reason
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                  placeholder="e.g. covered extra classes over Christmas"
                  className={`${input} mt-1 block w-full`}
                />
              </label>
              <button
                type="button"
                disabled={
                  isPending || !delta || Number(delta) === 0 || !reason.trim()
                }
                onClick={() =>
                  run(
                    () => addRentFreeOnceOff(trainer.id, Number(delta), reason),
                    `Once-off adjustment saved for ${trainer.name}.`,
                    () => {
                      setReason("");
                      close();
                    },
                  )
                }
                className={darkButton}
              >
                Save once-off
              </button>
              <p className="basis-full text-xs text-secondary-label">
                Applies to their current period only
                {balance ? ` (until ${dayLabel(balance.renewsOn)})` : ""}. Next
                period goes back to normal. The trainer sees the reason.
              </p>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <label className="text-xs font-medium text-foreground">
                Weeks every period
                <input
                  type="number"
                  min={0}
                  max={52}
                  step={1}
                  value={ongoing}
                  onChange={(e) => setOngoing(e.target.value)}
                  className={`${input} mt-1 block w-24`}
                />
              </label>
              <button
                type="button"
                disabled={isPending || ongoing === ""}
                onClick={() =>
                  run(
                    () => setRentFreeOngoing(trainer.id, Number(ongoing)),
                    `${trainer.name} now has ${ongoing} weeks every period.`,
                    close,
                  )
                }
                className={darkButton}
              >
                Save ongoing
              </button>
              {allowance?.weeks_per_period !== null &&
                allowance?.weeks_per_period !== undefined && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      run(
                        () => setRentFreeOngoing(trainer.id, null),
                        `${trainer.name} is back on the standard rule.`,
                        () => {
                          setOngoing("");
                          close();
                        },
                      )
                    }
                    className={smallButton}
                  >
                    Back to the standard rule
                  </button>
                )}
              <p className="basis-full text-xs text-secondary-label">
                Replaces the standard rule for {trainer.name} from now on, until
                you put them back on it. Once-off adjustments still add on top.
              </p>
            </div>
          )}
        </div>
      )}

      {panel === "hold" && allowance && (
        <div className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl bg-fill p-3">
          {allowance.on_hold ? (
            <>
              <p className="basis-full text-sm text-foreground">
                On hold
                {allowance.on_hold_reason
                  ? `: ${allowance.on_hold_reason}`
                  : ""}
                . {trainer.name} can&rsquo;t ask for a week until you lift it.
              </p>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  run(
                    () => setRentFreeHold(trainer.id, false, ""),
                    "Hold lifted.",
                    close,
                  )
                }
                className={darkButton}
              >
                Lift hold
              </button>
            </>
          ) : (
            <>
              <label className="min-w-0 flex-1 text-xs font-medium text-foreground">
                Reason (the trainer doesn&rsquo;t see this)
                <input
                  value={holdReason}
                  onChange={(e) => setHoldReason(e.target.value)}
                  maxLength={500}
                  placeholder="Serving notice, or in breach"
                  className={`${input} mt-1 block w-full`}
                />
              </label>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  run(
                    () => setRentFreeHold(trainer.id, true, holdReason),
                    `${trainer.name} is on hold.`,
                    close,
                  )
                }
                className={darkButton}
              >
                Put on hold
              </button>
              <p className="basis-full text-xs text-secondary-label">
                For a trainer serving notice or in breach. They can&rsquo;t ask
                for new weeks. Weeks already approved stay as they are: withdraw
                them from the log below if they no longer apply.
              </p>
            </>
          )}
        </div>
      )}

      {panel === "log" && (
        <div className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl bg-fill p-3">
          <label className="text-xs font-medium text-foreground">
            Week starting (a Monday)
            <input
              type="date"
              min={EARLIEST_RENT_FREE_DATE}
              max={latestRentFreeDate()}
              value={logWeek}
              onChange={(e) => setLogWeek(e.target.value)}
              className={`${input} mt-1 block`}
            />
          </label>
          <label className="min-w-0 flex-1 text-xs font-medium text-foreground">
            Note (optional)
            <input
              value={logNote}
              onChange={(e) => setLogNote(e.target.value)}
              maxLength={1000}
              placeholder="Asked in person"
              className={`${input} mt-1 block w-full`}
            />
          </label>
          <button
            type="button"
            disabled={isPending || !logWeek || !!logWeekProblem}
            onClick={() =>
              run(
                () => logRentFreeWeek(trainer.id, logWeek, logNote),
                `Logged ${weekLabel(logWeek)} for ${trainer.name}.`,
                () => {
                  close();
                  setLogWeek("");
                  setLogNote("");
                },
              )
            }
            className={darkButton}
          >
            Log as approved
          </button>
          {logWeekProblem && (
            <p className="basis-full text-xs text-red-700">{logWeekProblem}</p>
          )}
          <p className="basis-full text-xs text-secondary-label">
            For a week agreed outside the portal. It&rsquo;s logged as approved,
            and the trainer isn&rsquo;t emailed.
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
