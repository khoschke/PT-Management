"use client";

import { useState, useTransition } from "react";
import { OTHER_TYPE_KEY } from "@/lib/documents";
import type { DocumentType } from "@/lib/types";
import {
  addDocumentCoverage,
  deleteDocument,
  getDocumentDownloadUrl,
  rejectDocument,
  updateDocumentDetails,
  verifyDocument,
} from "../actions";
import type { ChecklistDoc } from "../checklist";
import type { DocumentFormState } from "../state";
import { ExpiryBadge, VerificationBadge } from "./DocumentBadges";
import { inputClass } from "./UploadForm";

const pill = "press rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-50";

function DownloadButton({ documentId }: { documentId: string }) {
  const [isPending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const { url } = await getDocumentDownloadUrl(documentId);
          if (url) window.open(url, "_blank", "noopener,noreferrer");
        })
      }
      className={`${pill} bg-fill text-foreground`}
    >
      {isPending ? "Opening..." : "View"}
    </button>
  );
}

function DeleteButton({ item }: { item: ChecklistDoc }) {
  const [isPending, startTransition] = useTransition();
  const shared = item.alsoOnFile.length > 0;
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        const msg = shared
          ? `Delete "${item.displayName}"? The file stays on file for ${item.alsoOnFile.join(" and ")}.`
          : `Delete "${item.displayName}"? This can't be undone.`;
        if (!confirm(msg)) return;
        startTransition(async () => {
          await deleteDocument(item.id);
        });
      }}
      className={`${pill} bg-fill text-red-600`}
    >
      Delete
    </button>
  );
}

function ManagerReview({ documentId }: { documentId: string }) {
  const [isPending, startTransition] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  if (rejecting) {
    return (
      <div className="flex w-full flex-wrap items-center gap-2">
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason, emailed to them (optional)"
          className="min-w-0 flex-1 rounded-full bg-fill px-3 py-1.5 text-xs text-foreground outline-none ring-1 ring-transparent focus:ring-2 focus:ring-foreground"
        />
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              await rejectDocument(documentId, reason);
              setRejecting(false);
              setReason("");
            })
          }
          className={`${pill} bg-red-600 text-white`}
        >
          Confirm reject
        </button>
        <button type="button" onClick={() => setRejecting(false)} className={`${pill} bg-fill text-foreground`}>
          Cancel
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            await verifyDocument(documentId);
          })
        }
        className={`${pill} bg-foreground text-white`}
      >
        Verify
      </button>
      <button type="button" onClick={() => setRejecting(true)} className={`${pill} bg-fill text-red-600`}>
        Reject
      </button>
    </>
  );
}

// Fix the type, name or expiry without uploading again; or say the same file
// also covers another type (CPR on a First Aid certificate filed as First Aid).
function EditPanel({ item, documentTypes, onDone }: { item: ChecklistDoc; documentTypes: DocumentType[]; onDone: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [typeId, setTypeId] = useState(item.documentTypeId);
  const [label, setLabel] = useState(item.customLabel ?? "");
  const [expiry, setExpiry] = useState(item.expiryDate ?? "");
  const [state, setState] = useState<DocumentFormState>({ status: "idle" });
  const coverChoices = documentTypes.filter((t) => t.key !== OTHER_TYPE_KEY && !item.fileTypeIds.includes(t.id));
  const [coverType, setCoverType] = useState(coverChoices[0]?.id ?? "");
  const [coverExpiry, setCoverExpiry] = useState("");
  const type = documentTypes.find((t) => t.id === typeId);
  const coverRule = documentTypes.find((t) => t.id === coverType)?.expiry_rule;

  const run = (fn: () => Promise<DocumentFormState>) =>
    startTransition(async () => {
      const result = await fn();
      setState(result);
      if (result.status === "success") onDone();
    });

  return (
    <div className="mt-3 border-t border-black/5 pt-3">
      {state.status === "error" && state.message && (
        <div className="mb-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{state.message}</div>
      )}
      <div className="grid gap-2 sm:grid-cols-3">
        <div>
          <label className="text-xs font-semibold text-foreground">Type</label>
          <select value={typeId} onChange={(e) => setTypeId(e.target.value)} className={inputClass}>
            {documentTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        {type?.key === OTHER_TYPE_KEY && (
          <div>
            <label className="text-xs font-semibold text-foreground">Name</label>
            <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={120} className={inputClass} />
          </div>
        )}
        {type?.expiry_rule !== "none" && (
          <div>
            <label className="text-xs font-semibold text-foreground">Expiry date</label>
            <input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} className={inputClass} />
          </div>
        )}
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={() => run(() => updateDocumentDetails(item.id, { documentTypeId: typeId, customLabel: label, expiryDate: expiry }))}
          className={`${pill} bg-foreground text-white`}
        >
          Save changes
        </button>
        <button type="button" onClick={onDone} className={`${pill} bg-fill text-foreground`}>
          Cancel
        </button>
      </div>

      {coverChoices.length > 0 && (
        <div className="mt-4 rounded-xl bg-fill/60 p-3">
          <p className="text-xs font-semibold text-foreground">This file also covers another document</p>
          <div className="mt-1 grid gap-2 sm:grid-cols-3">
            <select aria-label="Also covers" value={coverType} onChange={(e) => setCoverType(e.target.value)} className={inputClass}>
              {coverChoices.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            {coverRule !== "none" && (
              <input
                type="date"
                aria-label="Its expiry date"
                value={coverExpiry}
                onChange={(e) => setCoverExpiry(e.target.value)}
                className={inputClass}
              />
            )}
            <div className="flex items-end">
              <button
                type="button"
                disabled={isPending || !coverType}
                onClick={() => run(() => addDocumentCoverage(item.id, { documentTypeId: coverType, expiryDate: coverExpiry }))}
                className={`${pill} bg-foreground text-white`}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function DocumentRow({
  item,
  isManager,
  documentTypes,
  muted = false,
}: {
  item: ChecklistDoc;
  isManager: boolean;
  documentTypes: DocumentType[];
  muted?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <li className={`rounded-xl bg-fill/40 p-3 ${muted ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <VerificationBadge status={item.status} />
            <ExpiryBadge band={item.expiryBand} label={item.expiryLabel} />
            {item.expiryDate && <span className="text-xs text-secondary-label">Expiry {item.expiryDate}</span>}
          </div>
          <p className="mt-1 truncate text-sm text-foreground">{item.fileName}</p>
          <p className="text-xs text-secondary-label">
            {item.uploadedLabel}
            {item.alsoOnFile.length > 0 && ` · Also covers ${item.alsoOnFile.join(", ")}`}
          </p>
          {item.driveUrl && (
            <a href={item.driveUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-secondary-label underline underline-offset-2 hover:text-foreground">
              Open in Google Drive
            </a>
          )}
          {item.driveError && (
            <p className="text-xs text-red-600">Not copied to Google Drive yet. It will try again tonight.</p>
          )}
          {item.status === "rejected" && item.rejectionReason && (
            <p className="mt-1 text-sm text-red-600">Reason: {item.rejectionReason}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DownloadButton documentId={item.id} />
          {item.canEdit && (
            <button type="button" onClick={() => setEditing((v) => !v)} className={`${pill} bg-fill text-foreground`}>
              {editing ? "Close" : "Edit"}
            </button>
          )}
          {isManager && item.status !== "verified" && <ManagerReview documentId={item.id} />}
          <DeleteButton item={item} />
        </div>
      </div>
      {editing && <EditPanel item={item} documentTypes={documentTypes} onDone={() => setEditing(false)} />}
    </li>
  );
}
