// Turns a trainer's documents into the checklist the two document pages show
// (the trainer's own, and the PT Manager's view of one trainer). Runs on the
// server, so every date is worked out once and the client renders what it's
// given, with no hydration drift.

import { buildChecklist, slotLabel, summarise, type ComplianceSummary, type Person, type SlotState } from "@/lib/compliance";
import { toDocumentListItem, type DocumentListItem } from "@/lib/documents";
import type { DocumentType, TrainerDocument } from "@/lib/types";

export interface ChecklistDoc extends DocumentListItem {
  documentTypeId: string;
  /** "Uploaded 7 Dec 2026 by you" */
  uploadedLabel: string;
  /** Other types filed against the same file: "Also covers CPR". */
  alsoOnFile: string[];
  /** Types already filed against this file, so "also covers" doesn't offer them. */
  fileTypeIds: string[];
  canEdit: boolean;
  /** Managers only: the copy in the gym's Google Drive, or why it failed. */
  driveUrl: string | null;
  driveError: string | null;
}

export interface SlotView {
  key: string;
  typeId: string;
  label: string;
  required: boolean;
  state: SlotState;
  needsReview: boolean;
  current: ChecklistDoc[];
  previous: ChecklistDoc[];
}

const DAY = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Brisbane", day: "numeric", month: "short", year: "numeric" });

export function checklistView({
  types,
  docs,
  who,
  isManager,
  viewerId,
  names,
  now = new Date(),
}: {
  types: DocumentType[];
  docs: TrainerDocument[];
  who: Person;
  isManager: boolean;
  /** The signed-in user, so their own uploads read "by you". */
  viewerId: string;
  /** Uploader names the viewer may see (the PT Manager sees everyone's). */
  names: Record<string, string>;
  now?: Date;
}): { slots: SlotView[]; summary: ComplianceSummary } {
  const typeLabel = new Map(types.map((t) => [t.id, t.label]));
  const byFile = new Map<string, TrainerDocument[]>();
  for (const d of docs) byFile.set(d.file_path, [...(byFile.get(d.file_path) ?? []), d]);

  const view = (d: TrainerDocument): ChecklistDoc => {
    const sameFile = byFile.get(d.file_path) ?? [];
    const by = d.uploaded_by === viewerId ? "you" : d.uploaded_by && names[d.uploaded_by] ? names[d.uploaded_by] : isManager ? null : "the gym";
    return {
      ...toDocumentListItem(d, typeLabel.get(d.document_type_id) ?? "Document", now),
      documentTypeId: d.document_type_id,
      uploadedLabel: `Uploaded ${DAY.format(new Date(d.uploaded_at))}${by ? ` by ${by}` : ""}`,
      alsoOnFile: sameFile.filter((o) => o.id !== d.id).map((o) => typeLabel.get(o.document_type_id) ?? "Document"),
      fileTypeIds: sameFile.map((o) => o.document_type_id),
      canEdit: isManager || d.status === "pending",
      driveUrl: isManager && d.drive_file_id ? `https://drive.google.com/file/d/${d.drive_file_id}/view` : null,
      driveError: isManager && d.status === "verified" && !d.drive_file_id ? (d.drive_sync_error ?? null) : null,
    };
  };

  const slots = buildChecklist(types, docs, who, now);
  return {
    summary: summarise(slots),
    slots: slots.map((s) => ({
      key: s.key,
      typeId: s.type.id,
      label: slotLabel(s),
      required: s.required,
      state: s.state,
      needsReview: s.needsReview,
      current: s.current.map(view),
      previous: s.previous.map(view),
    })),
  };
}
