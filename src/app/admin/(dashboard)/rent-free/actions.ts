"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, hasManagerAccess } from "@/lib/auth";
import { actorFor, type Actor } from "@/lib/actor";
import { brisbaneToday } from "@/lib/documents";
import {
  sendOwnerActionNotice,
  sendRentFreeDecisionTrainer,
  sendRentFreeRequestManager,
  sendRentFreeWithdrawnManager,
} from "@/lib/email";
import {
  dayLabel,
  isMonday,
  periodFor,
  rentFreeBalance,
  rentFreeDateProblem,
  weekLabel,
  type RentFreeAdjustment,
  type RentFreeAllowance,
  type RentFreeRequest,
  type RentFreeSettings,
} from "@/lib/rentFree";
import type { ActionResult } from "../state";

// Rent-free weeks (0025_rent_free_weeks.sql; Karl, 7 Dec 2026). Trainers ask
// and withdraw through the two database functions, which hold the rules. The
// PT Manager sets allowances, decides, and can log or withdraw a week for any
// trainer. Emails are best-effort: a failed send never undoes the change.

const NOTE_MAX = 1000;

function cleanNote(note: string | null | undefined): string | null {
  const t = (note ?? "").trim().slice(0, NOTE_MAX);
  return t === "" ? null : t;
}

/** The database's own message for a rule it enforced, or a generic one. */
function dbMessage(
  error: { message?: string; code?: string } | null,
  fallback: string,
): string {
  if (!error) return fallback;
  if (error.code === "23505") return "There's already a request for that week.";
  if (
    error.code &&
    ["22023", "P0001", "P0002", "42501"].includes(error.code) &&
    error.message
  )
    return error.message;
  return fallback;
}

/** "2 of 4 weeks left in that period (renews 15 March 2027)" for one trainer and the week in question. */
async function balanceLine(
  trainerId: string,
  weekStart: string,
): Promise<string> {
  const supabase = await createClient();
  const [
    { data: settings },
    { data: allowance },
    { data: adjustments },
    { data: requests },
  ] = await Promise.all([
    supabase
      .from("rent_free_settings")
      .select("*")
      .maybeSingle<RentFreeSettings>(),
    supabase
      .from("rent_free_allowances")
      .select("*")
      .eq("trainer_id", trainerId)
      .maybeSingle<RentFreeAllowance>(),
    supabase
      .from("rent_free_adjustments")
      .select("period_start, weeks_delta")
      .eq("trainer_id", trainerId)
      .returns<RentFreeAdjustment[]>(),
    supabase
      .from("rent_free_requests")
      .select("week_start, status")
      .eq("trainer_id", trainerId)
      .returns<Pick<RentFreeRequest, "week_start" | "status">[]>(),
  ]);
  if (!allowance) return "Not set up";
  const b = rentFreeBalance(
    settings ?? null,
    allowance,
    adjustments ?? [],
    requests ?? [],
    brisbaneToday(),
    weekStart,
  );
  if (!b) return "Not set up";
  return `${b.left} of ${b.allowance} week${b.allowance === 1 ? "" : "s"} left in that period (renews ${dayLabel(b.renewsOn)})`;
}

async function trainerName(trainerId: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("trainers")
    .select("name")
    .eq("id", trainerId)
    .maybeSingle<{ name: string }>();
  return data?.name ?? "A trainer";
}

function revalidate() {
  revalidatePath("/admin/rent-free");
}

async function trySend(fn: () => Promise<void>) {
  try {
    await fn();
  } catch (e) {
    console.error("Rent-free email failed", e);
  }
}

// ---------------------------------------------------------------------------
// Trainer
// ---------------------------------------------------------------------------

export async function requestRentFreeWeek(
  weekStart: string,
  note: string,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  const trainerId = user?.profile?.trainer_id;
  if (user?.profile?.role !== "trainer" || !trainerId)
    return {
      ok: false,
      message: "Only trainers can request a rent-free week.",
    };
  if (!isMonday(weekStart))
    return { ok: false, message: "Pick a week starting on a Monday." };

  const supabase = await createClient();
  const trainerNote = cleanNote(note);
  const { error } = await supabase.rpc("request_rent_free_week", {
    p_week_start: weekStart,
    p_note: trainerNote,
  });
  if (error)
    return {
      ok: false,
      message: dbMessage(
        error,
        "Couldn't send your request. Please try again.",
      ),
    };

  const managerEmail = process.env.PT_MANAGER_EMAIL;
  if (managerEmail) {
    const [name, balance] = await Promise.all([
      trainerName(trainerId),
      balanceLine(trainerId, weekStart),
    ]);
    await trySend(() =>
      sendRentFreeRequestManager(managerEmail, {
        trainerName: name,
        week: weekLabel(weekStart),
        note: trainerNote,
        balanceLine: `${balance}, if approved`,
      }),
    );
  }
  revalidate();
  return { ok: true };
}

export async function withdrawRentFreeRequest(
  requestId: string,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  const trainerId = user?.profile?.trainer_id;
  if (user?.profile?.role !== "trainer" || !trainerId)
    return {
      ok: false,
      message: "Only trainers can withdraw their own requests.",
    };

  const supabase = await createClient();
  const { data: row } = await supabase
    .from("rent_free_requests")
    .select("week_start")
    .eq("id", requestId)
    .maybeSingle<{ week_start: string }>();
  const { data: wasStatus, error } = await supabase.rpc(
    "cancel_rent_free_request",
    { p_id: requestId },
  );
  if (error)
    return {
      ok: false,
      message: dbMessage(
        error,
        "Couldn't withdraw that request. Please try again.",
      ),
    };

  // An approved week given back changes what rent is due, so the PT Manager
  // hears about it. A pending one just drops off their list.
  const managerEmail = process.env.PT_MANAGER_EMAIL;
  if (wasStatus === "approved" && managerEmail && row) {
    const [name, balance] = await Promise.all([
      trainerName(trainerId),
      balanceLine(trainerId, row.week_start),
    ]);
    await trySend(() =>
      sendRentFreeWithdrawnManager(managerEmail, {
        trainerName: name,
        week: weekLabel(row.week_start),
        balanceLine: balance,
      }),
    );
  }
  revalidate();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// PT Manager
// ---------------------------------------------------------------------------

async function requireManager(): Promise<{ id: string; actor: Actor } | null> {
  const user = await getCurrentUser();
  return user && hasManagerAccess(user.profile?.role)
    ? { id: user.id, actor: actorFor(user.profile) }
    : null;
}

// When an owner does something here, the PT Manager hears about it, so rent
// never changes behind their back (Karl, 8 Dec 2026). The PT Manager's own
// changes send nothing: they made them.
async function tellPtManagerIfOwner(
  manager: { actor: Actor },
  what: string,
  rows: [string, string][],
) {
  const managerEmail = process.env.PT_MANAGER_EMAIL;
  if (!manager.actor.isOwner || !managerEmail) return;
  await trySend(() =>
    sendOwnerActionNotice(managerEmail, {
      ownerName: manager.actor.name,
      what,
      rows,
      path: "/admin/rent-free",
    }),
  );
}

export async function decideRentFreeRequest(
  requestId: string,
  approve: boolean,
  note: string,
): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager)
    return { ok: false, message: "Only the PT Manager can decide requests." };

  const supabase = await createClient();
  const managerNote = cleanNote(note);
  const { data: updated, error } = await supabase
    .from("rent_free_requests")
    .update({
      status: approve ? "approved" : "declined",
      manager_note: managerNote,
      decided_by: manager.id,
      decided_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .eq("status", "pending")
    .select("trainer_id, week_start")
    .maybeSingle<{ trainer_id: string; week_start: string }>();
  if (error)
    return {
      ok: false,
      message: "Couldn't save that decision. Please try again.",
    };
  if (!updated)
    return {
      ok: false,
      message: "That request has already been decided or withdrawn.",
    };

  const { data: trainer } = await supabase
    .from("trainers")
    .select("name, email")
    .eq("id", updated.trainer_id)
    .maybeSingle<{ name: string; email: string | null }>();
  if (trainer?.email) {
    const balance = await balanceLine(updated.trainer_id, updated.week_start);
    await trySend(() =>
      sendRentFreeDecisionTrainer(trainer.email as string, {
        trainerName: trainer.name,
        week: weekLabel(updated.week_start),
        approved: approve,
        managerNote,
        balanceLine: balance,
        decidedBy: manager.actor.signature,
      }),
    );
  }
  await tellPtManagerIfOwner(
    manager,
    approve ? "approved a rent-free week" : "declined a rent-free week",
    [
      ["Trainer", trainer?.name ?? "A trainer"],
      ["Week", weekLabel(updated.week_start)],
      ...(managerNote ? ([["Their note", managerNote]] as [string, string][]) : []),
    ],
  );
  revalidate();
  return { ok: true };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (d: string) =>
  DATE_RE.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
const isWeeks = (n: number) => Number.isInteger(n) && n >= 0 && n <= 52;

/** The standard rule every trainer follows unless they have an ongoing figure. */
export async function saveRentFreeStandard(
  waitWeeks: number,
  noticeWeeks: number,
  weeksByYear: number[],
): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager)
    return {
      ok: false,
      message: "Only the PT Manager can set the standard rule.",
    };
  if (!Number.isInteger(waitWeeks) || waitWeeks < 0 || waitWeeks > 104)
    return {
      ok: false,
      message: "The wait must be a whole number of weeks, 0 to 104.",
    };
  if (!isWeeks(noticeWeeks))
    return {
      ok: false,
      message: "Notice must be a whole number of weeks, 0 to 52.",
    };
  if (
    weeksByYear.length < 1 ||
    weeksByYear.length > 10 ||
    !weeksByYear.every(isWeeks)
  ) {
    return {
      ok: false,
      message: "Each year's weeks must be a whole number from 0 to 52.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("rent_free_settings").upsert({
    id: true,
    wait_weeks: waitWeeks,
    notice_weeks: noticeWeeks,
    weeks_by_year: weeksByYear,
    updated_at: new Date().toISOString(),
    updated_by: manager.id,
  });
  if (error)
    return {
      ok: false,
      message: "Couldn't save the standard rule. Please try again.",
    };
  await tellPtManagerIfOwner(manager, "changed the rent-free standard rule", [
    ["What changed", "The standard rule every trainer follows"],
  ]);
  revalidate();
  return { ok: true };
}

/** A trainer's commencement date, which starts them on the standard rule. */
export async function setRentFreeCommencement(
  trainerId: string,
  anchor: string,
): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager)
    return { ok: false, message: "Only the PT Manager can do that." };
  if (!isDate(anchor))
    return { ok: false, message: "Enter their commencement date." };
  const anchorProblem = rentFreeDateProblem(anchor);
  if (anchorProblem) return { ok: false, message: anchorProblem };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("rent_free_allowances")
    .select("trainer_id")
    .eq("trainer_id", trainerId)
    .maybeSingle();
  const now = new Date().toISOString();
  const { error } = existing
    ? await supabase
        .from("rent_free_allowances")
        .update({
          period_anchor: anchor,
          updated_at: now,
          updated_by: manager.id,
        })
        .eq("trainer_id", trainerId)
    : await supabase
        .from("rent_free_allowances")
        .insert({
          trainer_id: trainerId,
          period_anchor: anchor,
          updated_by: manager.id,
        });
  if (error)
    return { ok: false, message: "Couldn't save that date. Please try again." };
  await tellPtManagerIfOwner(manager, "set a rent-free commencement date", [
    ["Trainer", await trainerName(trainerId)],
    ["Commencement", dayLabel(anchor)],
  ]);
  revalidate();
  return { ok: true };
}

/** Ongoing: a different number of weeks every period for this trainer. Null goes back to the standard. */
export async function setRentFreeOngoing(
  trainerId: string,
  weeks: number | null,
): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager)
    return { ok: false, message: "Only the PT Manager can do that." };
  if (weeks !== null && !isWeeks(weeks))
    return { ok: false, message: "Weeks must be a whole number from 0 to 52." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rent_free_allowances")
    .update({
      weeks_per_period: weeks,
      updated_at: new Date().toISOString(),
      updated_by: manager.id,
    })
    .eq("trainer_id", trainerId)
    .select("trainer_id")
    .maybeSingle();
  if (error)
    return { ok: false, message: "Couldn't save that. Please try again." };
  if (!data)
    return { ok: false, message: "Add their commencement date first." };
  await tellPtManagerIfOwner(manager, "changed an ongoing rent-free allowance", [
    ["Trainer", await trainerName(trainerId)],
    ["Ongoing", weeks === null ? "Back on the standard rule" : `${weeks} week${weeks === 1 ? "" : "s"} every period`],
  ]);
  revalidate();
  return { ok: true };
}

/** Once-off: plus or minus weeks for this trainer's current period only. */
export async function addRentFreeOnceOff(
  trainerId: string,
  weeksDelta: number,
  reason: string,
): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager)
    return { ok: false, message: "Only the PT Manager can do that." };
  if (
    !Number.isInteger(weeksDelta) ||
    weeksDelta === 0 ||
    Math.abs(weeksDelta) > 52
  ) {
    return {
      ok: false,
      message: "Enter how many weeks to add or take off, for example 1 or -1.",
    };
  }
  const why = (reason ?? "").trim().slice(0, 500);
  if (!why)
    return {
      ok: false,
      message: "Add a short reason, so there's a record of why.",
    };

  const supabase = await createClient();
  const { data: allowance } = await supabase
    .from("rent_free_allowances")
    .select("period_anchor")
    .eq("trainer_id", trainerId)
    .maybeSingle<{ period_anchor: string }>();
  if (!allowance)
    return { ok: false, message: "Add their commencement date first." };
  const { start } = periodFor(allowance.period_anchor, brisbaneToday());
  const { error } = await supabase.from("rent_free_adjustments").insert({
    trainer_id: trainerId,
    period_start: start,
    weeks_delta: weeksDelta,
    reason: why,
    created_by: manager.id,
  });
  if (error)
    return {
      ok: false,
      message: "Couldn't save that adjustment. Please try again.",
    };
  await tellPtManagerIfOwner(manager, "made a once-off rent-free adjustment", [
    ["Trainer", await trainerName(trainerId)],
    ["Adjustment", `${weeksDelta > 0 ? "+" : ""}${weeksDelta} week${Math.abs(weeksDelta) === 1 ? "" : "s"} this period`],
    ["Reason", why],
  ]);
  revalidate();
  return { ok: true };
}

export async function removeRentFreeOnceOff(
  adjustmentId: string,
): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager)
    return { ok: false, message: "Only the PT Manager can do that." };
  const supabase = await createClient();
  const { data: removed, error } = await supabase
    .from("rent_free_adjustments")
    .delete()
    .eq("id", adjustmentId)
    .select("trainer_id, weeks_delta, reason")
    .maybeSingle<{ trainer_id: string; weeks_delta: number; reason: string }>();
  if (error)
    return {
      ok: false,
      message: "Couldn't remove that adjustment. Please try again.",
    };
  if (removed) {
    await tellPtManagerIfOwner(manager, "removed a once-off rent-free adjustment", [
      ["Trainer", await trainerName(removed.trainer_id)],
      ["Adjustment", `${removed.weeks_delta > 0 ? "+" : ""}${removed.weeks_delta} weeks`],
      ["Reason", removed.reason],
    ]);
  }
  revalidate();
  return { ok: true };
}

/** In breach or serving notice: no new requests while it's on. */
export async function setRentFreeHold(
  trainerId: string,
  onHold: boolean,
  reason: string,
): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager)
    return { ok: false, message: "Only the PT Manager can do that." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rent_free_allowances")
    .update({
      on_hold: onHold,
      on_hold_reason: onHold
        ? (reason ?? "").trim().slice(0, 500) || null
        : null,
      updated_at: new Date().toISOString(),
      updated_by: manager.id,
    })
    .eq("trainer_id", trainerId)
    .select("trainer_id")
    .maybeSingle();
  if (error)
    return { ok: false, message: "Couldn't save that. Please try again." };
  if (!data)
    return { ok: false, message: "Add their commencement date first." };
  await tellPtManagerIfOwner(
    manager,
    onHold ? "put a trainer's rent-free weeks on hold" : "took a trainer's rent-free weeks off hold",
    [
      ["Trainer", await trainerName(trainerId)],
      ...(onHold && (reason ?? "").trim() ? ([["Reason", (reason ?? "").trim()]] as [string, string][]) : []),
    ],
  );
  revalidate();
  return { ok: true };
}

/** Log a week for a trainer directly, already approved (asked in person, or a correction). */
export async function logRentFreeWeek(
  trainerId: string,
  weekStart: string,
  note: string,
): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager)
    return {
      ok: false,
      message: "Only the PT Manager can log a week for a trainer.",
    };
  if (!isMonday(weekStart))
    return { ok: false, message: "Pick a week starting on a Monday." };
  const weekProblem = rentFreeDateProblem(weekStart);
  if (weekProblem) return { ok: false, message: weekProblem };

  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase.from("rent_free_requests").insert({
    trainer_id: trainerId,
    week_start: weekStart,
    status: "approved",
    manager_note: cleanNote(note),
    decided_by: manager.id,
    decided_at: now,
  });
  if (error)
    return {
      ok: false,
      message: dbMessage(error, "Couldn't log that week. Please try again."),
    };
  await tellPtManagerIfOwner(manager, "logged a rent-free week", [
    ["Trainer", await trainerName(trainerId)],
    ["Week", weekLabel(weekStart)],
  ]);
  revalidate();
  return { ok: true };
}

/** Withdraw a pending or approved week for a trainer (a mistake, or plans changed). */
export async function managerWithdrawRentFreeWeek(
  requestId: string,
): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager)
    return { ok: false, message: "Only the PT Manager can do that." };

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("rent_free_requests")
    .update({
      status: "cancelled",
      decided_by: manager.id,
      decided_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .in("status", ["pending", "approved"])
    .select("trainer_id, week_start")
    .maybeSingle<{ trainer_id: string; week_start: string }>();
  if (error)
    return {
      ok: false,
      message: "Couldn't withdraw that week. Please try again.",
    };
  if (!updated)
    return {
      ok: false,
      message: "That week has already been decided or withdrawn.",
    };
  await tellPtManagerIfOwner(manager, "withdrew a rent-free week", [
    ["Trainer", await trainerName(updated.trainer_id)],
    ["Week", weekLabel(updated.week_start)],
  ]);
  revalidate();
  return { ok: true };
}
