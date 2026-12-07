import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { brisbaneToday } from "@/lib/documents";
import type { RentFreeAllowance, RentFreeRequest } from "@/lib/rentFree";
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

  if (role === "manager") {
    const [{ data: trainers }, { data: allowances }, { data: requests }] = await Promise.all([
      supabase.from("trainers").select("id, name").eq("active", true).order("name").returns<{ id: string; name: string }[]>(),
      supabase.from("rent_free_allowances").select("*").returns<RentFreeAllowance[]>(),
      supabase.from("rent_free_requests").select("*").order("week_start", { ascending: false }).returns<RentFreeRequest[]>(),
    ]);
    return (
      <div>
        <h1 className="display-heading text-[28px] text-foreground">Rent-free weeks</h1>
        <p className="mt-1 max-w-2xl text-[15px] text-secondary-label">
          Requests from trainers, and where each trainer is up to. Set each trainer&rsquo;s weeks and the date their
          period runs from to match their own agreement. Periods renew on that date each year, and unused weeks
          don&rsquo;t carry over.
        </p>
        <ManagerRentFree trainers={trainers ?? []} allowances={allowances ?? []} requests={requests ?? []} today={today} />
      </div>
    );
  }

  if (role !== "trainer" || !user.profile.trainer_id) redirect("/admin");

  const trainerId = user.profile.trainer_id;
  const [{ data: allowance }, { data: requests }] = await Promise.all([
    supabase.from("rent_free_allowances").select("*").eq("trainer_id", trainerId).maybeSingle<RentFreeAllowance>(),
    supabase
      .from("rent_free_requests")
      .select("*")
      .eq("trainer_id", trainerId)
      .order("week_start", { ascending: false })
      .returns<RentFreeRequest[]>(),
  ]);

  return (
    <div>
      <h1 className="display-heading text-[28px] text-foreground">Rent-free weeks</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-secondary-label">
        Ask for a rent-free week here and the PT Manager gets an email to approve it. You&rsquo;ll get an email back
        either way. How many weeks you have comes from your own agreement. Your signed copy, once it&rsquo;s on
        file, is in{" "}
        <Link href="/admin/documents" className="font-medium text-foreground underline underline-offset-2">
          My documents
        </Link>
        .
      </p>
      <TrainerRentFree allowance={allowance ?? null} requests={requests ?? []} today={today} />
    </div>
  );
}
