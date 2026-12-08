import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, hasManagerAccess } from "@/lib/auth";
import { getStaffTrainerIds } from "@/lib/staff";
import type { DocumentType, Trainer, TrainerDocument } from "@/lib/types";
import { checklistView } from "../../documents/checklist";
import ChecklistView from "../../documents/components/ChecklistView";

export const dynamic = "force-dynamic";

export default async function TrainerCompliancePage({
  params,
}: {
  params: Promise<{ trainerId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !hasManagerAccess(user.profile?.role)) redirect("/admin");

  const { trainerId } = await params;
  const supabase = await createClient();

  const [{ data: trainer }, { data: documents }, { data: types }, { data: people }, staffIds] = await Promise.all([
    supabase
      .from("trainers")
      .select("id, name, active")
      .eq("id", trainerId)
      .maybeSingle<Pick<Trainer, "id" | "name" | "active">>(),
    supabase.from("trainer_documents").select("*").eq("trainer_id", trainerId).returns<TrainerDocument[]>(),
    supabase.from("document_types").select("*").order("sort_order").returns<DocumentType[]>(),
    supabase.from("profiles").select("id, full_name").returns<{ id: string; full_name: string | null }[]>(),
    getStaffTrainerIds(supabase),
  ]);

  if (!trainer) notFound();

  const names = Object.fromEntries((people ?? []).filter((p) => p.full_name).map((p) => [p.id, p.full_name as string]));
  const isStaff = staffIds.has(trainer.id);
  const { slots, summary } = checklistView({
    types: types ?? [],
    docs: documents ?? [],
    who: { isStaff, active: trainer.active },
    isManager: true,
    viewerId: user.id,
    names,
  });

  return (
    <div>
      <Link href="/admin/compliance" className="text-sm font-semibold text-secondary-label hover:text-foreground">
        &larr; Compliance
      </Link>
      <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-foreground">{trainer.name}</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-secondary-label">
        {!trainer.active
          ? "Inactive, so nothing is required of them. Their documents stay on file."
          : summary.missing.length > 0
            ? `Missing: ${summary.missing.join(", ")}. `
            : "Every required document is on file. "}
        {trainer.active && "Anything you upload here is verified straight away."}
      </p>

      <div className="mt-6">
        <ChecklistView
          slots={slots}
          trainerId={trainer.id}
          isManager
          documentTypes={(types ?? []).filter((t) => t.active)}
        />
      </div>
    </div>
  );
}
