import { createClient } from "@/lib/supabase/server";
import type { CurrentUser } from "@/lib/auth";
import type { HealthLead, HealthMonth, HealthTargets, HealthWeek } from "@/lib/businessHealth";

// Everything the Business Health page and its export read, for the signed-in
// PT only. Item 26 is private to the PT: the three business_health_* tables
// are readable only by the owning trainer account (0030_business_health.sql),
// so these queries go through the user's own session and NEVER the service
// role, which would bypass that. The .eq("user_id", ...) filters are belt and
// braces; RLS is the gate.

export interface BusinessHealthData {
  weeks: HealthWeek[];
  months: HealthMonth[];
  targets: HealthTargets | null;
  leads: HealthLead[];
}

// numeric columns come back from PostgREST as strings or numbers depending on
// size; make them numbers so the sums can't concatenate.
function num(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export async function loadBusinessHealth(user: CurrentUser, trainerId: string): Promise<BusinessHealthData> {
  const supabase = await createClient();
  const [{ data: weeks }, { data: months }, { data: targets }, { data: leads }] = await Promise.all([
    supabase.from("business_health_weeks").select("*").eq("user_id", user.id).order("week_start", { ascending: false }),
    supabase.from("business_health_months").select("*").eq("user_id", user.id).order("month_start", { ascending: false }),
    supabase.from("business_health_targets").select("*").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("leads")
      .select("allocated_trainer_id, first_contacted_at, status_history(new_status, changed_at)")
      .is("deleted_at", null)
      .eq("allocated_trainer_id", trainerId)
      .returns<HealthLead[]>(),
  ]);

  return {
    weeks: (weeks ?? []).map((w) => ({
      week_start: w.week_start,
      sales_chats: num(w.sales_chats),
      paid_sessions: num(w.paid_sessions),
      active_clients: num(w.active_clients),
      recurring_revenue: num(w.recurring_revenue),
      note: w.note ?? null,
    })),
    months: (months ?? []).map((m) => ({
      month_start: m.month_start,
      clients_at_start: num(m.clients_at_start),
      new_clients: num(m.new_clients),
      clients_lost: num(m.clients_lost),
      referrals: num(m.referrals),
      note: m.note ?? null,
    })),
    targets: targets
      ? {
          leads_contacted: num(targets.leads_contacted),
          booking_rate: num(targets.booking_rate),
          sign_on_rate: num(targets.sign_on_rate),
          sign_ons: num(targets.sign_ons),
          paid_sessions: num(targets.paid_sessions),
          active_clients: num(targets.active_clients),
          sessions_per_client: num(targets.sessions_per_client),
          recurring_revenue: num(targets.recurring_revenue),
          max_churn: num(targets.max_churn),
          average_stay_months: num(targets.average_stay_months),
          referrals: num(targets.referrals),
        }
      : null,
    leads: leads ?? [],
  };
}
