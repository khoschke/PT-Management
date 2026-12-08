"use client";

import { useEffect, useRef, useState } from "react";
import type { DocumentType } from "@/lib/types";
import { ALLOWED_EXTENSIONS, OTHER_TYPE_KEY, expiryRuleHint } from "@/lib/documents";
import { uploadDocumentFile } from "../upload";
import { initialDocumentFormState, type CoverInput, type DocumentFormState } from "../state";

export const inputClass =
  "mt-1.5 w-full rounded-xl border-none bg-fill px-3.5 py-2.5 text-sm text-foreground outline-none ring-1 ring-transparent transition focus:ring-2 focus:ring-foreground";

/**
 * "This certificate also covers..." rows: other types on the same file, each
 * with its own expiry. First Aid and CPR usually come on one certificate but
 * run out on different dates (Karl, 8 Dec 2026).
 */
export function CoverFields({
  documentTypes,
  primaryTypeId,
  covers,
  onChange,
  errors = {},
}: {
  documentTypes: DocumentType[];
  primaryTypeId: string;
  covers: CoverInput[];
  onChange: (covers: CoverInput[]) => void;
  errors?: Record<string, string>;
}) {
  const choices = documentTypes.filter((t) => t.key !== OTHER_TYPE_KEY && t.id !== primaryTypeId);
  if (choices.length === 0) return null;
  const set = (i: number, patch: Partial<CoverInput>) => onChange(covers.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  return (
    <div className="mt-3">
      {covers.map((cover, i) => {
        const type = documentTypes.find((t) => t.id === cover.documentTypeId);
        return (
          <div key={i} className="mb-3 rounded-xl bg-fill/60 p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">Also covers</span>
              <button
                type="button"
                onClick={() => onChange(covers.filter((_, j) => j !== i))}
                className="text-xs font-semibold text-secondary-label hover:text-foreground"
              >
                Remove
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <select
                  aria-label="Also covers"
                  value={cover.documentTypeId}
                  onChange={(e) => set(i, { documentTypeId: e.target.value })}
                  className={inputClass}
                >
                  {choices.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                {errors[`cover${i}Type`] && <p className="mt-1 text-xs text-red-600">{errors[`cover${i}Type`]}</p>}
              </div>
              {type?.expiry_rule !== "none" && (
                <div>
                  <input
                    type="date"
                    aria-label={`${type?.label ?? "Its"} expiry date`}
                    value={cover.expiryDate}
                    onChange={(e) => set(i, { expiryDate: e.target.value })}
                    className={inputClass}
                  />
                  <p className="mt-1 text-xs text-secondary-label">
                    Its own expiry{type?.expiry_rule === "optional" ? " (optional)" : ""}
                  </p>
                  {errors[`cover${i}Expiry`] && <p className="mt-1 text-xs text-red-600">{errors[`cover${i}Expiry`]}</p>}
                </div>
              )}
            </div>
          </div>
        );
      })}
      {covers.length < 3 && (
        <button
          type="button"
          onClick={() => {
            const next = choices.find((t) => !covers.some((c) => c.documentTypeId === t.id)) ?? choices[0];
            onChange([...covers, { documentTypeId: next.id, expiryDate: "" }]);
          }}
          className="text-sm font-semibold text-foreground underline underline-offset-2"
        >
          + This file also covers another document (e.g. CPR on a First Aid certificate)
        </button>
      )}
    </div>
  );
}

/** Starting "also covers" rows for a type: CPR alongside First Aid, and the other way round. */
export function defaultCovers(documentTypes: DocumentType[], typeId: string): CoverInput[] {
  const key = documentTypes.find((t) => t.id === typeId)?.key;
  const partner = key === "first_aid" ? "cpr" : key === "cpr" ? "first_aid" : null;
  const partnerType = partner ? documentTypes.find((t) => t.key === partner) : null;
  return partnerType ? [{ documentTypeId: partnerType.id, expiryDate: "" }] : [];
}

export default function UploadForm({
  trainerId,
  documentTypes,
  presetTypeId,
  startOpen = false,
  openLabel = "Upload a document",
  onClose,
}: {
  trainerId: string;
  documentTypes: DocumentType[];
  /** Fixes the type (an upload from a checklist slot). */
  presetTypeId?: string;
  startOpen?: boolean;
  openLabel?: string;
  onClose?: () => void;
}) {
  const [state, setState] = useState<DocumentFormState>(initialDocumentFormState);
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(startOpen);
  const firstType = presetTypeId ?? documentTypes[0]?.id ?? "";
  const [selectedTypeId, setSelectedTypeId] = useState(firstType);
  const [covers, setCovers] = useState<CoverInput[]>(() => defaultCovers(documentTypes, firstType));
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Opened from an email link: bring it into view.
  useEffect(() => {
    if (startOpen) formRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [startOpen]);

  function close() {
    setOpen(false);
    setState(initialDocumentFormState);
    onClose?.();
  }

  function chooseType(id: string) {
    setSelectedTypeId(id);
    setCovers(defaultCovers(documentTypes, id));
  }

  // Submitted by hand, so a failed upload keeps everything filled in.
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setState(initialDocumentFormState);
    const result = await uploadDocumentFile(
      {
        trainerId,
        documentTypeId: selectedTypeId,
        customLabel: form.get("customLabel")?.toString() ?? "",
        expiryDate: form.get("expiryDate")?.toString() ?? "",
        alsoCovers: covers,
      },
      fileRef.current?.files?.[0],
    );
    setPending(false);
    setState(result);
    if (result.status === "success") {
      formRef.current?.reset();
      setSelectedTypeId(firstType);
      setCovers(defaultCovers(documentTypes, firstType));
      close();
    }
  }

  const selectedType = documentTypes.find((t) => t.id === selectedTypeId);
  const isOther = selectedType?.key === OTHER_TYPE_KEY;
  const showExpiry = selectedType && selectedType.expiry_rule !== "none";
  const expiryRequired = selectedType?.expiry_rule === "required";
  const errors = state.fieldErrors ?? {};

  if (documentTypes.length === 0) {
    return <p className="text-sm text-secondary-label">No document types are set up yet. Ask the PT Manager to add some first.</p>;
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="press self-start rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-white"
      >
        {openLabel}
      </button>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-black/5 bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]"
    >
      <h2 className="text-sm font-semibold text-foreground">
        {presetTypeId && selectedType ? `Upload ${selectedType.label}` : "Upload a document"}
      </h2>
      {state.status === "error" && state.message && (
        <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{state.message}</div>
      )}

      {!presetTypeId && (
        <div className="mt-3">
          <label className="text-sm font-semibold text-foreground" htmlFor={`type-${trainerId}`}>
            Document type
          </label>
          <select
            id={`type-${trainerId}`}
            name="documentTypeId"
            value={selectedTypeId}
            onChange={(e) => chooseType(e.target.value)}
            className={inputClass}
          >
            {documentTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.label}
              </option>
            ))}
          </select>
          {selectedType && <p className="mt-1 text-xs text-secondary-label">{expiryRuleHint(selectedType.expiry_rule)}</p>}
        </div>
      )}

      {isOther && (
        <div className="mt-3">
          <label className="text-sm font-semibold text-foreground">Document name</label>
          <input name="customLabel" type="text" maxLength={120} placeholder="e.g. Blue Card, Working with Children" className={inputClass} />
          {errors.customLabel && <p className="mt-1 text-xs text-red-600">{errors.customLabel}</p>}
        </div>
      )}

      {showExpiry && (
        <div className="mt-3">
          <label className="text-sm font-semibold text-foreground">
            {selectedType.label} expiry date{" "}
            {expiryRequired ? "" : <span className="font-normal text-secondary-label">(optional)</span>}
          </label>
          <input name="expiryDate" type="date" required={expiryRequired} className={inputClass} />
          {errors.expiryDate && <p className="mt-1 text-xs text-red-600">{errors.expiryDate}</p>}
        </div>
      )}

      {!isOther && (
        <CoverFields documentTypes={documentTypes} primaryTypeId={selectedTypeId} covers={covers} onChange={setCovers} errors={errors} />
      )}

      <div className="mt-3">
        <label className="text-sm font-semibold text-foreground">File</label>
        <input
          ref={fileRef}
          name="file"
          type="file"
          required
          accept={ALLOWED_EXTENSIONS.join(",")}
          className="mt-1.5 block w-full text-sm text-secondary-label file:mr-3 file:rounded-full file:border-0 file:bg-fill file:px-4 file:py-2 file:text-sm file:font-semibold file:text-foreground"
        />
        <p className="mt-1 text-xs text-secondary-label">PDF, JPG or PNG, up to 10 MB. A photo from your phone is fine.</p>
        {errors.file && <p className="mt-1 text-xs text-red-600">{errors.file}</p>}
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="press rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Uploading..." : "Upload document"}
        </button>
        <button
          type="button"
          onClick={close}
          disabled={pending}
          className="press rounded-full bg-fill px-4 py-2 text-sm font-semibold text-foreground disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
