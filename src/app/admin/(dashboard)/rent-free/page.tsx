import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, hasManagerAccess } from "@/lib/auth";
import { brisbaneToday } from "@/lib/documents";
import type {
  RentFreeAdjustment,
  RentFreeAllowance,
  RentFreeRequest,
  RentFreeSettings,
} from "@/lib/rentFree";
import TrainerRentFree from "./components/TrainerRentFree";
import ManagerRentFree from "./components/ManagerRentFree";

export const dynamic = "force-dynamic";

// Rent-free weeks (0025_rent_free_weeks.sql; Karl, 7 Dec 2026). A trainer sees
// their balance and asks for a week; the PT Manager sees everyone's, decides
// requests and sets each trainer's allowance from their agreement.

export default async function RentFreePage() {
  const user = await getCurrentUser();
  if (!user?.profile) redirect("/admin/login");
  const role = user.profile.role;
  const supabase = await createClient();
  const today = brisbaneToday();

  if (hasManagerAccess(role)) {
    const [
      { data: trainers },
      { data: settings },
      { data: allowances },
      { data: adjustments },
      { data: requests },
      { data: setup },
    ] = await Promise.all([
      supabase
        .from("trainers")
        .select("id, name")
        .eq("active", true)
        .order("name")
        .returns<{ id: string; name: string }[]>(),
      supabase
        .from("rent_free_settings")
        .select("*")
        .maybeSingle<RentFreeSettings>(),
      supabase
        .from("rent_free_allowances")
        .select("*")
        .returns<RentFreeAllowance[]>(),
      supabase
        .from("rent_free_adjustments")
        .select("*")
        .order("created_at")
        .returns<RentFreeAdjustment[]>(),
      supabase
        .from("rent_free_requests")
        .select("*")
        .order("week_start", { ascending: false })
        .returns<RentFreeRequest[]>(),
      // Start dates already entered on the Setup checklist, to pre-fill a
      // commencement date that hasn't been set here yet.
      supabase
        .from("trainer_setup_checklists")
        .select("trainer_id, start_date")
        .returns<{ trainer_id: string; start_date: string | null }[]>(),
    ]);
    const setupStart = Object.fromEntries(
      (setup ?? [])
        .filter((r) => r.start_date)
        .map((r) => [r.trainer_id, r.start_date as string]),
    );
    return (
      <div>
        <h1 className="display-heading text-[28px] text-foreground">
          Rent-free weeks
        </h1>
        <p className="mt-1 max-w-2xl text-[15px] text-secondary-label">
          Every trainer follows the standard rule from their commencement date,
          so all you enter per trainer is that date. Adjust one trainer once-off
          (this period only) or ongoing (every period until you change it back).
        </p>
        <ManagerRentFree
          trainers={trainers ?? []}
          settings={settings ?? null}
          allowances={allowances ?? []}
          adjustments={adjustments ?? []}
          requests={requests ?? []}
          setupStart={setupStart}
          today={today}
        />
      </div>
    );
  }

  if (role !== "trainer" || !user.profile.trainer_id) redirect("/admin");

  const trainerId = user.profile.trainer_id;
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
      .select("*")
      .eq("trainer_id", trainerId)
      .returns<RentFreeAdjustment[]>(),
    supabase
      .from("rent_free_requests")
      .select("*")
      .eq("trainer_id", trainerId)
      .order("week_start", { ascending: false })
      .returns<RentFreeRequest[]>(),
  ]);

  return (
    <div>
      <h1 className="display-heading text-[28px] text-foreground">
        Rent-free weeks
      </h1>
      <p className="mt-1 max-w-2xl text-[15px] text-secondary-label">
        Ask for a rent-free week here and the PT Manager gets an email to
        approve it. You&rsquo;ll get an email back either way. How many weeks
        you have comes from your own agreement. Your signed copy, once
        it&rsquo;s on file, is in{" "}
        <Link
          href="/admin/documents"
          className="font-medium text-foreground underline underline-offset-2"
        >
          My documents
        </Link>
        .
      </p>
      <TrainerRentFree
        settings={settings ?? null}
        allowance={allowance ?? null}
        adjustments={adjustments ?? []}
        requests={requests ?? []}
        today={today}
      />
    </div>
  );
}
