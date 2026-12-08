"use client";

import { useRef, useState } from "react";
import type { DocumentType } from "@/lib/types";
import { ALLOWED_EXTENSIONS, DOCUMENTS_BUCKET, OTHER_TYPE_KEY, expiryRuleHint, validateFile } from "@/lib/documents";
import { createClient } from "@/lib/supabase/client";
import { prepareDocumentUpload, recordUploadedDocument } from "../actions";
import { initialDocumentFormState, type DocumentFormState } from "../state";

const inputClass =
  "mt-1.5 w-full rounded-xl border-none bg-fill px-3.5 py-2.5 text-sm text-foreground outline-none ring-1 ring-transparent transition focus:ring-2 focus:ring-foreground";

function UploadButton({ pending }: { pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="press rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
    >
      {pending ? "Uploading..." : "Upload document"}
    </button>
  );
}

export default function UploadForm({
  trainerId,
  documentTypes,
}: {
  trainerId: string;
  documentTypes: DocumentType[];
}) {
  const [state, setState] = useState<DocumentFormState>(initialDocumentFormState);
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedTypeId, setSelectedTypeId] = useState(documentTypes[0]?.id ?? "");
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // The file goes straight from the browser to storage, never through a server
  // action: those refuse anything over 1 MB, which is what crashed the page on
  // bigger scans (8 Dec 2026). Submitted by hand, so a failed upload keeps
  // everything the person filled in.
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = fileRef.current?.files?.[0];
    if (!file || file.size === 0) {
      setState({ status: "error", message: "Choose a file to upload.", fieldErrors: { file: "Choose a file to upload." } });
      return;
    }
    const fileError = validateFile(file);
    if (fileError) {
      setState({ status: "error", message: fileError, fieldErrors: { file: fileError } });
      return;
    }
    const input = {
      trainerId,
      documentTypeId: form.get("documentTypeId")?.toString() ?? "",
      customLabel: form.get("customLabel")?.toString() ?? "",
      expiryDate: form.get("expiryDate")?.toString() ?? "",
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
    };

    setPending(true);
    setState(initialDocumentFormState);
    try {
      const prepared = await prepareDocumentUpload(input);
      if (!prepared.ok) {
        setState(prepared.state);
        return;
      }
      const { error } = await createClient()
        .storage.from(DOCUMENTS_BUCKET)
        .upload(prepared.objectPath, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (error) {
        setState({ status: "error", message: "The file didn't upload. Check your connection and try again." });
        return;
      }
      const result = await recordUploadedDocument({ ...input, objectPath: prepared.objectPath });
      setState(result);
      if (result.status === "success") {
        formRef.current?.reset();
        setOpen(false);
        setSelectedTypeId(documentTypes[0]?.id ?? "");
      }
    } catch {
      setState({ status: "error", message: "Something went wrong uploading that file. Please try again." });
    } finally {
      setPending(false);
    }
  }

  const selectedType = documentTypes.find((t) => t.id === selectedTypeId);
  const isOther = selectedType?.key === OTHER_TYPE_KEY;
  const showExpiry = selectedType && selectedType.expiry_rule !== "none";
  const expiryRequired = selectedType?.expiry_rule === "required";
  const errors = state.fieldErrors ?? {};

  if (documentTypes.length === 0) {
    return (
      <p className="text-sm text-secondary-label">
        No document types are set up yet. Ask the PT manager to add some first.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="press self-start rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-white"
      >
        Upload a document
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
      <h2 className="text-sm font-semibold text-foreground">Upload a document</h2>
      {state.status === "error" && state.message && (
        <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{state.message}</div>
      )}

      <input type="hidden" name="trainerId" value={trainerId} />

      <div className="mt-3">
        <label className="text-sm font-semibold text-foreground">Document type</label>
        <select
          name="documentTypeId"
          value={selectedTypeId}
          onChange={(e) => setSelectedTypeId(e.target.value)}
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

      {isOther && (
        <div className="mt-3">
          <label className="text-sm font-semibold text-foreground">Document name</label>
          <input
            name="customLabel"
            type="text"
            maxLength={120}
            placeholder="e.g. Blue Card, Working with Children"
            className={inputClass}
          />
          {errors.customLabel && <p className="mt-1 text-xs text-red-600">{errors.customLabel}</p>}
        </div>
      )}

      {showExpiry && (
        <div className="mt-3">
          <label className="text-sm font-semibold text-foreground">
            Expiry date {expiryRequired ? "" : <span className="font-normal text-secondary-label">(optional)</span>}
          </label>
          <input name="expiryDate" type="date" required={expiryRequired} className={inputClass} />
          {errors.expiryDate && <p className="mt-1 text-xs text-red-600">{errors.expiryDate}</p>}
        </div>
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
        <p className="mt-1 text-xs text-secondary-label">PDF, JPG or PNG, up to 10 MB.</p>
        {errors.file && <p className="mt-1 text-xs text-red-600">{errors.file}</p>}
      </div>

      <div className="mt-4 flex gap-2">
        <UploadButton pending={pending} />
        <button
          type="button"
          onClick={() => setOpen(false)}
          disabled={pending}
          className="press rounded-full bg-fill px-4 py-2 text-sm font-semibold text-foreground disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
