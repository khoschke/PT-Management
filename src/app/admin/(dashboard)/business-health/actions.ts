"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { isFirstOfMonth, isMonday, type HealthTargets } from "@/lib/businessHealth";
import type { ActionResult } from "../state";

// Business Health (item 26). Every write goes through the PT's own session,
// and RLS (0030_business_health.sql) only lets a trainer touch rows keyed on
// their own account. The role check here is defence in depth, and the reason
// a manager gets a clear message rather than a silent zero-row write.

const PATH = "/admin/business-health";
const NOTE_MAX = 2000;

export interface WeekInput {
  week_start: string;
  sales_chats: number | null;
  paid_sessions: number | null;
  active_clients: number | null;
  recurring_revenue: number | null;
  note: string;
}

export interface MonthInput {
  month_start: string;
  clients_at_start: number | null;
  new_clients: number | null;
  clients_lost: number | null;
  referrals: number | null;
  note: string;
}

async function ownTrainer(): Promise<{ userId: string } | null> {
  const user = await getCurrentUser();
  if (!user?.profile || user.profile.role !== "trainer") return null;
  return { userId: user.id };
}

const NOT_YOURS: ActionResult = { ok: false, message: "Only a PT can keep a business health log." };

function count(value: number | null): number | null | "bad" {
  if (value === null) return null;
  return Number.isInteger(value) && value >= 0 && value <= 1000 ? value : "bad";
}

function cleanNote(note: string): string | null {
  const t = note.trim().slice(0, NOTE_MAX);
  return t === "" ? null : t;
}

export async function saveWeek(input: WeekInput): Promise<ActionResult> {
  const me = await ownTrainer();
  if (!me) return NOT_YOURS;
  if (!isMonday(input.week_start)) return { ok: false, message: "Pick the Monday the week starts on." };

  const fields = {
    sales_chats: count(input.sales_chats),
    paid_sessions: count(input.paid_sessions),
    active_clients: count(input.active_clients),
  };
  if (Object.values(fields).includes("bad")) return { ok: false, message: "Use whole numbers from 0 to 1000." };
  const revenue = input.recurring_revenue;
  if (revenue !== null && (!Number.isFinite(revenue) || revenue < 0 || revenue > 1_000_000)) {
    return { ok: false, message: "Revenue needs to be a dollar amount of 0 or more." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("business_health_weeks").upsert(
    {
      user_id: me.userId,
      week_start: input.week_start,
      ...fields,
      recurring_revenue: revenue === null ? null : Math.round(revenue * 100) / 100,
      note: cleanNote(input.note),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,week_start" },
  );
  if (error) return { ok: false, message: "That week didn't save. Try again." };
  revalidatePath(PATH);
  return { ok: true };
}

export async function saveMonth(input: MonthInput): Promise<ActionResult> {
  const me = await ownTrainer();
  if (!me) return NOT_YOURS;
  if (!isFirstOfMonth(input.month_start)) return { ok: false, message: "Pick a month." };

  const fields = {
    clients_at_start: count(input.clients_at_start),
    new_clients: count(input.new_clients),
    clients_lost: count(input.clients_lost),
    referrals: count(input.referrals),
  };
  if (Object.values(fields).includes("bad")) return { ok: false, message: "Use whole numbers from 0 to 1000." };

  const supabase = await createClient();
  const { error } = await supabase.from("business_health_months").upsert(
    {
      user_id: me.userId,
      month_start: input.month_start,
      ...fields,
      note: cleanNote(input.note),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,month_start" },
  );
  if (error) return { ok: false, message: "That month didn't save. Try again." };
  revalidatePath(PATH);
  return { ok: true };
}

const RATE_FIELDS = new Set<keyof HealthTargets>(["booking_rate", "sign_on_rate", "max_churn"]);

export async function saveTargets(input: HealthTargets): Promise<ActionResult> {
  const me = await ownTrainer();
  if (!me) return NOT_YOURS;

  const row: Record<string, number | null> = {};
  for (const [key, value] of Object.entries(input) as [keyof HealthTargets, number | null][]) {
    if (value === null) {
      row[key] = null;
      continue;
    }
    if (!Number.isFinite(value) || value < 0 || (RATE_FIELDS.has(key) && value > 1)) {
      return { ok: false, message: "Targets need to be numbers of 0 or more, and percentages 100 or less." };
    }
    row[key] = value;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("business_health_targets")
    .upsert({ user_id: me.userId, ...row, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return { ok: false, message: "Your targets didn't save. Try again." };
  revalidatePath(PATH);
  return { ok: true };
}

/** Go back to the tracker's starting points. */
export async function resetTargets(): Promise<ActionResult> {
  const me = await ownTrainer();
  if (!me) return NOT_YOURS;
  const supabase = await createClient();
  const { error } = await supabase.from("business_health_targets").delete().eq("user_id", me.userId);
  if (error) return { ok: false, message: "That didn't work. Try again." };
  revalidatePath(PATH);
  return { ok: true };
}

export async function deleteWeek(weekStart: string): Promise<ActionResult> {
  const me = await ownTrainer();
  if (!me) return NOT_YOURS;
  const supabase = await createClient();
  const { error } = await supabase
    .from("business_health_weeks")
    .delete()
    .eq("user_id", me.userId)
    .eq("week_start", weekStart);
  if (error) return { ok: false, message: "That week didn't delete. Try again." };
  revalidatePath(PATH);
  return { ok: true };
}

export async function deleteMonth(monthStart: string): Promise<ActionResult> {
  const me = await ownTrainer();
  if (!me) return NOT_YOURS;
  const supabase = await createClient();
  const { error } = await supabase
    .from("business_health_months")
    .delete()
    .eq("user_id", me.userId)
    .eq("month_start", monthStart);
  if (error) return { ok: false, message: "That month didn't delete. Try again." };
  revalidatePath(PATH);
  return { ok: true };
}

/**
 * Deletes every business health row the PT has: weekly log, monthly log and
 * targets. For a PT leaving the gym, after they have exported. Their leads are
 * untouched, so the auto-filled numbers are not "deleted", they were never
 * stored here. The caller must type DELETE to confirm.
 */
export async function deleteAllBusinessHealth(confirmation: string): Promise<ActionResult> {
  const me = await ownTrainer();
  if (!me) return NOT_YOURS;
  if (confirmation.trim().toUpperCase() !== "DELETE") return { ok: false, message: "Type DELETE to confirm." };

  const supabase = await createClient();
  const results = await Promise.all([
    supabase.from("business_health_weeks").delete().eq("user_id", me.userId),
    supabase.from("business_health_months").delete().eq("user_id", me.userId),
    supabase.from("business_health_targets").delete().eq("user_id", me.userId),
  ]);
  if (results.some((r) => r.error)) {
    return { ok: false, message: "Not everything deleted. Try again, and nothing you've already exported is affected." };
  }
  revalidatePath(PATH);
  return { ok: true };
}
