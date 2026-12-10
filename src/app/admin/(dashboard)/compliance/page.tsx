import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, hasManagerAccess } from "@/lib/auth";
import { getStaffTrainerIds } from "@/lib/staff";
import { buildChecklist, summarise, type Headline, type Slot, type SlotState } from "@/lib/compliance";
import type { DocumentType, Trainer, TrainerDocument } from "@/lib/types";
import MissingRemindersToggle from "./components/MissingRemindersToggle";

export const dynamic = "force-dynamic";

const HEADLINE: Record<Headline, { label: string; className: string }> = {
  action: { label: "Action needed", className: "bg-red-50 text-red-700" },
  review: { label: "Pending review", className: "bg-blue-50 text-blue-700" },
  soon: { label: "Renewal due soon", className: "bg-amber-50 text-amber-700" },
  ok: { label: "All current", className: "bg-green-50 text-green-700" },
  none: { label: "No documents", className: "bg-fill text-secondary-label" },
};

// One cell of the grid: a dot and a word, so it reads without colour too.
const CELL: Record<SlotState, { label: string; className: string }> = {
  ok: { label: "Current", className: "text-green-700" },
  soon: { label: "Due soon", className: "text-amber-700" },
  pending: { label: "Review", className: "text-blue-700" },
  expired: { label: "Expired", className: "text-red-700" },
  rejected: { label: "Rejected", className: "text-red-700" },
  missing: { label: "Missing", className: "text-red-700" },
};

function Cell({ slot }: { slot: Slot | undefined }) {
  if (!slot) return <span className="text-black/25">n/a</span>;
  const cell = CELL[slot.state];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold ${cell.className}`}>
      <span aria-hidden className="h-2 w-2 rounded-full bg-current" />
      {cell.label}
      {slot.needsReview && slot.state !== "pending" && <span className="text-blue-700">+ review</span>}
    </span>
  );
}

export default async function CompliancePage() {
  const user = await getCurrentUser();
  if (!hasManagerAccess(user?.profile?.role)) redirect("/admin");

  const supabase = await createClient();
  const now = new Date();

  // Staff are deliberately included. They operate as PTs and carry the same
  // certs, insurances and first aid, so leaving them off the one screen that
  // answers "is everyone clear to train clients" would put a hole in it.
  const [{ data: trainers }, { data: documents }, { data: types }, { data: settings }, staffTrainerIds] = await Promise.all([
    supabase
      .from("trainers")
      .select("id, name, active")
      .order("active", { ascending: false })
      .order("name")
      .returns<Pick<Trainer, "id" | "name" | "active">[]>(),
    supabase.from("trainer_documents").select("*").returns<TrainerDocument[]>(),
    supabase.from("document_types").select("*").order("sort_order").returns<DocumentType[]>(),
    supabase.from("compliance_settings").select("missing_reminders_enabled").maybeSingle<{ missing_reminders_enabled: boolean }>(),
    getStaffTrainerIds(supabase),
  ]);

  const byTrainer = new Map<string, TrainerDocument[]>();
  for (const doc of documents ?? []) byTrainer.set(doc.trainer_id, [...(byTrainer.get(doc.trainer_id) ?? []), doc]);

  // The grid's columns: every document somebody is required to have.
  const columns = (types ?? []).filter((t) => t.active && t.required_for !== "nobody");

  const rows = (trainers ?? []).map((trainer) => {
    const isStaff = staffTrainerIds.has(trainer.id);
    const slots = buildChecklist(types ?? [], byTrainer.get(trainer.id) ?? [], { isStaff, active: trainer.active }, now);
    const bare = (typeId: string) => slots.find((s) => s.key === `${typeId}::`);
    const extras = slots.filter((s) => !columns.some((c) => s.key === `${c.id}::`));
    return { trainer, isStaff, slots, bare, extras, summary: summarise(slots) };
  });
  const active = rows.filter((r) => r.trainer.active);
  const inactive = rows.filter((r) => !r.trainer.active);
  const attention = active.filter((r) => r.summary.headline !== "ok").length;

  const nameCell = (r: (typeof rows)[number]) => (
    <Link href={`/admin/compliance/${r.trainer.id}`} className="font-semibold text-foreground hover:underline">
      {r.trainer.name}
      {r.isStaff && <span className="ml-1.5 text-xs font-normal text-secondary-label">Development</span>}
    </Link>
  );

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-foreground">Compliance</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-secondary-label">
            Whether everyone has what they need on file, including staff on the development pathway.{" "}
            {attention === 0 ? "Everyone is current." : `${attention} ${attention === 1 ? "person needs" : "people need"} attention.`}
          </p>
        </div>
        <Link href="/admin/compliance/types" className="press rounded-full bg-fill px-4 py-2 text-sm font-semibold text-foreground">
          Manage document types
        </Link>
      </div>

      <MissingRemindersToggle enabled={settings?.missing_reminders_enabled ?? false} />

      {/* The grid, on anything wider than a phone. */}
      <div className="mt-6 hidden overflow-x-auto rounded-2xl border border-black/5 bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)] md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-black/5 text-xs text-secondary-label">
              <th className="sticky left-0 bg-surface px-4 py-3 font-semibold">Trainer</th>
              {columns.map((c) => (
                <th key={c.id} className="px-3 py-3 font-semibold">
                  {c.label}
                </th>
              ))}
              <th className="px-3 py-3 font-semibold">Other</th>
              <th className="px-4 py-3 font-semibold">Overall</th>
            </tr>
          </thead>
          <tbody>
            {active.map((r) => (
              <tr key={r.trainer.id} className="border-b border-black/5 last:border-0 hover:bg-fill/40">
                <td className="sticky left-0 bg-surface px-4 py-3">{nameCell(r)}</td>
                {columns.map((c) => (
                  <td key={c.id} className="px-3 py-3">
                    <Cell slot={r.bare(c.id)} />
                  </td>
                ))}
                <td className="px-3 py-3 text-xs text-secondary-label">
                  {r.extras.length === 0 ? (
                    <span className="text-black/25">None</span>
                  ) : (
                    r.extras.map((s) => (
                      <div key={s.key} className="whitespace-nowrap">
                        {s.customLabel ?? s.type.label} <Cell slot={s} />
                      </div>
                    ))
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${HEADLINE[r.summary.headline].className}`}>
                    {HEADLINE[r.summary.headline].label}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cards, on a phone. */}
      <ul className="mt-6 flex flex-col gap-3 md:hidden">
        {active.map((r) => {
          const h = HEADLINE[r.summary.headline];
          return (
            <li key={r.trainer.id}>
              <Link
                href={`/admin/compliance/${r.trainer.id}`}
                className="press block rounded-2xl border border-black/5 bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold tracking-tight text-foreground">{r.trainer.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${h.className}`}>{h.label}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-secondary-label">
                  {r.summary.missing.length > 0 && <span className="text-red-600">Missing {r.summary.missing.join(", ")}</span>}
                  {r.summary.expired > 0 && <span className="text-red-600">{r.summary.expired} expired</span>}
                  {r.summary.rejected > 0 && <span className="text-red-600">{r.summary.rejected} rejected</span>}
                  {r.summary.soon > 0 && <span className="text-amber-700">{r.summary.soon} due soon</span>}
                  {r.summary.pending > 0 && <span className="text-blue-700">{r.summary.pending} to review</span>}
                  {r.summary.headline === "ok" && <span>Everything on file</span>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {inactive.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-semibold text-secondary-label hover:text-foreground">
            Inactive trainers ({inactive.length}): nothing required, documents kept on file
          </summary>
          <ul className="mt-2 flex flex-col gap-1">
            {inactive.map((r) => (
              <li key={r.trainer.id} className="text-sm">
                {nameCell(r)}{" "}
                <span className="text-secondary-label">
                  {r.summary.total} document{r.summary.total === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
