import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, hasManagerAccess } from "@/lib/auth";
import type { DocumentType, TrainerDocument } from "@/lib/types";
import { checklistView } from "./checklist";
import ChecklistView from "./components/ChecklistView";

export const dynamic = "force-dynamic";

// A trainer's own documents, as a checklist of what the gym needs from them.
// Reminder emails link here with ?upload=<type id>, which opens that card's
// upload form, so a trainer renews a certificate themselves instead of
// emailing it to the PT Manager (Karl, 8 Dec 2026).
export default async function MyDocumentsPage({ searchParams }: { searchParams: Promise<{ upload?: string }> }) {
  const user = await getCurrentUser();
  if (!user?.profile) redirect("/admin/login");

  // The manager has no documents of their own; send them to the overview.
  if (hasManagerAccess(user.profile.role) || !user.profile.trainer_id) {
    redirect("/admin/compliance");
  }

  const trainerId = user.profile.trainer_id;
  const { upload } = await searchParams;
  const supabase = await createClient();

  const [{ data: documents }, { data: types }, { data: trainer }] = await Promise.all([
    supabase.from("trainer_documents").select("*").eq("trainer_id", trainerId).returns<TrainerDocument[]>(),
    supabase.from("document_types").select("*").order("sort_order").returns<DocumentType[]>(),
    supabase.from("trainers").select("active").eq("id", trainerId).maybeSingle<{ active: boolean }>(),
  ]);

  const { slots, summary } = checklistView({
    types: types ?? [],
    docs: documents ?? [],
    who: { isStaff: user.profile.role === "staff", active: trainer?.active ?? true },
    isManager: false,
    viewerId: user.id,
    names: {},
  });
  const outstanding = summary.missing.length + summary.expired + summary.rejected;

  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-foreground">My documents</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-secondary-label">
        {outstanding > 0
          ? `The gym needs ${outstanding} document${outstanding === 1 ? "" : "s"} from you: they're marked in red below. `
          : "Everything the gym needs from you is on file. "}
        Upload each one here yourself. The PT Manager reviews every upload, and you&rsquo;ll get an email with a link
        back here before anything expires.
      </p>

      <div className="mt-6">
        <ChecklistView
          slots={slots}
          trainerId={trainerId}
          isManager={false}
          documentTypes={(types ?? []).filter((t) => t.active)}
          openTypeId={upload}
        />
      </div>
    </div>
  );
}
