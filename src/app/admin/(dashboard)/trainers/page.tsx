import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, hasManagerAccess } from "@/lib/auth";
import { getStaffTrainerIds } from "@/lib/staff";
import type { Trainer } from "@/lib/types";
import TrainerRoster from "./components/TrainerRoster";

export const dynamic = "force-dynamic";

export default async function TrainersPage() {
  const user = await getCurrentUser();
  if (!hasManagerAccess(user?.profile?.role)) {
    redirect("/admin");
  }

  const supabase = await createClient();
  const [{ data: allTrainers }, staffTrainerIds] = await Promise.all([
    supabase
      .from("trainers")
      .select("*")
      .order("active", { ascending: false })
      .order("name")
      .returns<Trainer[]>(),
    getStaffTrainerIds(supabase),
  ]);

  // Staff on the development pathway own an inactive trainers row, but this is
  // the PT roster and the source of the lead allocation list, so they are not
  // it. They live on /admin/development until they are promoted.
  const trainers = (allTrainers ?? []).filter((t) => !staffTrainerIds.has(t.id));

  return (
    <div>
      <h1 className="display-heading text-[28px] text-foreground">Trainer roster</h1>
      <p className="mt-1 text-[15px] text-secondary-label">
        Deactivating a trainer takes them off the public form and the allocation suggestion, but keeps every lead
        they&rsquo;ve already worked.
      </p>
      <TrainerRoster trainers={trainers ?? []} />
    </div>
  );
}
