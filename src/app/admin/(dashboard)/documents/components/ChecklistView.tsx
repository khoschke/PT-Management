"use client";

import { useState } from "react";
import type { SlotState } from "@/lib/compliance";
import type { DocumentType } from "@/lib/types";
import type { SlotView } from "../checklist";
import BulkUpload from "./BulkUpload";
import { DocumentRow } from "./DocumentList";
import UploadForm from "./UploadForm";

// One card per document a trainer needs, plus anything else on file (Karl,
// 8 Dec 2026). Each card says where that document stands and has its own
// upload button, so nobody picks the type from a list. A renewal pushes the
// old certificate down into "Previous versions".

export const STATE_BADGE: Record<SlotState, { label: string; className: string }> = {
  ok: { label: "Current", className: "bg-green-50 text-green-700" },
  soon: { label: "Renewal due soon", className: "bg-amber-50 text-amber-700" },
  pending: { label: "Pending review", className: "bg-blue-50 text-blue-700" },
  expired: { label: "Expired", className: "bg-red-50 text-red-700" },
  rejected: { label: "Not accepted", className: "bg-red-50 text-red-700" },
  missing: { label: "Missing", className: "bg-red-50 text-red-700" },
};

function uploadLabel(slot: SlotView): string {
  if (slot.state === "missing" || slot.state === "rejected") return "Upload";
  if (slot.state === "expired" || slot.state === "soon") return "Upload the renewal";
  return "Upload a newer one";
}

function SlotCard({
  slot,
  trainerId,
  isManager,
  documentTypes,
  openUpload,
}: {
  slot: SlotView;
  trainerId: string;
  isManager: boolean;
  documentTypes: DocumentType[];
  openUpload: boolean;
}) {
  const [uploading, setUploading] = useState(openUpload);
  const badge = STATE_BADGE[slot.state];
  const urgent = slot.state === "missing" || slot.state === "rejected" || slot.state === "expired";
  const canUpload = documentTypes.some((t) => t.id === slot.typeId);

  return (
    <li
      id={`slot-${slot.typeId}`}
      className={`rounded-2xl border bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)] ${
        urgent && slot.required ? "border-red-200" : "border-black/5"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold tracking-tight text-foreground">{slot.label}</span>
          {slot.required && <span className="rounded-full bg-fill px-2 py-0.5 text-xs font-semibold text-secondary-label">Required</span>}
        </div>
        <div className="flex items-center gap-2">
          {slot.needsReview && slot.state !== "pending" && (
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">Renewal to review</span>
          )}
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badge.className}`}>{badge.label}</span>
        </div>
      </div>

      {slot.current.length === 0 ? (
        <p className="mt-2 text-sm text-secondary-label">Nothing on file yet.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {slot.current.map((item) => (
            <DocumentRow key={item.id} item={item} isManager={isManager} documentTypes={documentTypes} />
          ))}
        </ul>
      )}

      {canUpload && (
        <div className="mt-3 flex flex-col">
          {uploading ? (
            <UploadForm
              trainerId={trainerId}
              documentTypes={documentTypes}
              presetTypeId={slot.typeId}
              startOpen
              onClose={() => setUploading(false)}
            />
          ) : (
            <button
              type="button"
              onClick={() => setUploading(true)}
              className={`press self-start rounded-full px-4 py-2 text-sm font-semibold ${
                urgent ? "bg-foreground text-white" : "bg-fill text-foreground"
              }`}
            >
              {uploadLabel(slot)}
            </button>
          )}
        </div>
      )}

      {slot.previous.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-secondary-label hover:text-foreground">
            Previous versions ({slot.previous.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-2">
            {slot.previous.map((item) => (
              <DocumentRow key={item.id} item={item} isManager={isManager} documentTypes={documentTypes} muted />
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

export default function ChecklistView({
  slots,
  trainerId,
  isManager,
  documentTypes,
  openTypeId,
}: {
  slots: SlotView[];
  trainerId: string;
  isManager: boolean;
  /** Active types, for uploading and editing. */
  documentTypes: DocumentType[];
  /** From an email link (?upload=...): that card opens with its upload form. */
  openTypeId?: string;
}) {
  const openInSlot = openTypeId && slots.some((s) => s.typeId === openTypeId) ? openTypeId : undefined;
  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-3">
        {slots.map((slot, i) => (
          <SlotCard
            key={slot.key}
            slot={slot}
            trainerId={trainerId}
            isManager={isManager}
            documentTypes={documentTypes}
            openUpload={!!openInSlot && slot.typeId === openInSlot && slots.findIndex((s) => s.typeId === openInSlot) === i}
          />
        ))}
      </ul>
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-foreground">Anything else</h2>
        <div className="flex flex-wrap gap-2">
          <UploadForm
            trainerId={trainerId}
            documentTypes={documentTypes}
            openLabel="Upload another document"
            startOpen={!!openTypeId && !openInSlot}
            presetTypeId={openTypeId && !openInSlot && documentTypes.some((t) => t.id === openTypeId) ? openTypeId : undefined}
          />
          <BulkUpload trainerId={trainerId} documentTypes={documentTypes} />
        </div>
      </div>
    </div>
  );
}
