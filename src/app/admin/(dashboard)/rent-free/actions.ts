"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { brisbaneToday } from "@/lib/documents";
import {
  sendRentFreeDecisionTrainer,
  sendRentFreeRequestManager,
  sendRentFreeWithdrawnManager,
} from "@/lib/email";
import {
  dayLabel,
  isMonday,
  rentFreeBalance,
  weekLabel,
  type RentFreeAllowance,
  type RentFreeRequest,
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
function dbMessage(error: { message?: string; code?: string } | null, fallback: string): string {
  if (!error) return fallback;
  if (error.code === "23505") return "There's already a request for that week.";
  if (error.code && ["22023", "P0001", "P0002", "42501"].includes(error.code) && error.message) return error.message;
  return fallback;
}

/** "2 of 4 weeks left this period (renews 15 March 2027)" for one trainer and the week in question. */
async function balanceLine(trainerId: string, weekStart: string): Promise<string> {
  const supabase = await createClient();
  const [{ data: allowance }, { data: requests }] = await Promise.all([
    supabase.from("rent_free_allowances").select("*").eq("trainer_id", trainerId).maybeSingle<RentFreeAllowance>(),
    supabase.from("rent_free_requests").select("week_start, status").eq("trainer_id", trainerId).returns<Pick<RentFreeRequest, "week_start" | "status">[]>(),
  ]);
  if (!allowance) return "No allowance set";
  const b = rentFreeBalance(allowance, requests ?? [], brisbaneToday(), weekStart);
  return `${b.left} of ${b.allowance} week${b.allowance === 1 ? "" : "s"} left in that period (renews ${dayLabel(b.renewsOn)})`;
}

async function trainerName(trainerId: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.from("trainers").select("name").eq("id", trainerId).maybeSingle<{ name: string }>();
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

export async function requestRentFreeWeek(weekStart: string, note: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  const trainerId = user?.profile?.trainer_id;
  if (user?.profile?.role !== "trainer" || !trainerId) return { ok: false, message: "Only trainers can request a rent-free week." };
  if (!isMonday(weekStart)) return { ok: false, message: "Pick a week starting on a Monday." };

  const supabase = await createClient();
  const trainerNote = cleanNote(note);
  const { error } = await supabase.rpc("request_rent_free_week", { p_week_start: weekStart, p_note: trainerNote });
  if (error) return { ok: false, message: dbMessage(error, "Couldn't send your request. Please try again.") };

  const managerEmail = process.env.PT_MANAGER_EMAIL;
  if (managerEmail) {
    const [name, balance] = await Promise.all([trainerName(trainerId), balanceLine(trainerId, weekStart)]);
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

export async function withdrawRentFreeRequest(requestId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  const trainerId = user?.profile?.trainer_id;
  if (user?.profile?.role !== "trainer" || !trainerId) return { ok: false, message: "Only trainers can withdraw their own requests." };

  const supabase = await createClient();
  const { data: row } = await supabase.from("rent_free_requests").select("week_start").eq("id", requestId).maybeSingle<{ week_start: string }>();
  const { data: wasStatus, error } = await supabase.rpc("cancel_rent_free_request", { p_id: requestId });
  if (error) return { ok: false, message: dbMessage(error, "Couldn't withdraw that request. Please try again.") };

  // An approved week given back changes what rent is due, so the PT Manager
  // hears about it. A pending one just drops off their list.
  const managerEmail = process.env.PT_MANAGER_EMAIL;
  if (wasStatus === "approved" && managerEmail && row) {
    const [name, balance] = await Promise.all([trainerName(trainerId), balanceLine(trainerId, row.week_start)]);
    await trySend(() =>
      sendRentFreeWithdrawnManager(managerEmail, { trainerName: name, week: weekLabel(row.week_start), balanceLine: balance }),
    );
  }
  revalidate();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// PT Manager
// ---------------------------------------------------------------------------

async function requireManager(): Promise<{ id: string } | null> {
  const user = await getCurrentUser();
  return user?.profile?.role === "manager" ? { id: user.id } : null;
}

export async function decideRentFreeRequest(requestId: string, approve: boolean, note: string): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager) return { ok: false, message: "Only the PT Manager can decide requests." };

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
  if (error) return { ok: false, message: "Couldn't save that decision. Please try again." };
  if (!updated) return { ok: false, message: "That request has already been decided or withdrawn." };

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
      }),
    );
  }
  revalidate();
  return { ok: true };
}

export async function setRentFreeAllowance(trainerId: string, weeks: number, anchor: string): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager) return { ok: false, message: "Only the PT Manager can set allowances." };
  if (!Number.isInteger(weeks) || weeks < 0 || weeks > 52) return { ok: false, message: "Weeks must be a whole number from 0 to 52." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchor) || Number.isNaN(Date.parse(`${anchor}T00:00:00Z`))) {
    return { ok: false, message: "Enter the date their period runs from." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("rent_free_allowances").upsert({
    trainer_id: trainerId,
    weeks_per_period: weeks,
    period_anchor: anchor,
    updated_at: new Date().toISOString(),
    updated_by: manager.id,
  });
  if (error) return { ok: false, message: "Couldn't save that allowance. Please try again." };
  revalidate();
  return { ok: true };
}

/** Log a week for a trainer directly, already approved (asked in person, or a correction). */
export async function logRentFreeWeek(trainerId: string, weekStart: string, note: string): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager) return { ok: false, message: "Only the PT Manager can log a week for a trainer." };
  if (!isMonday(weekStart)) return { ok: false, message: "Pick a week starting on a Monday." };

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
  if (error) return { ok: false, message: dbMessage(error, "Couldn't log that week. Please try again.") };
  revalidate();
  return { ok: true };
}

/** Withdraw a pending or approved week for a trainer (a mistake, or plans changed). */
export async function managerWithdrawRentFreeWeek(requestId: string): Promise<ActionResult> {
  const manager = await requireManager();
  if (!manager) return { ok: false, message: "Only the PT Manager can do that." };

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("rent_free_requests")
    .update({ status: "cancelled", decided_by: manager.id, decided_at: new Date().toISOString() })
    .eq("id", requestId)
    .in("status", ["pending", "approved"])
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, message: "Couldn't withdraw that week. Please try again." };
  if (!updated) return { ok: false, message: "That week has already been decided or withdrawn." };
  revalidate();
  return { ok: true };
}
