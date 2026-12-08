"use client";

import { useState } from "react";
import { guessDocumentTypes } from "@/lib/compliance";
import { ALLOWED_EXTENSIONS, OTHER_TYPE_KEY } from "@/lib/documents";
import type { DocumentType } from "@/lib/types";
import type { CoverInput } from "../state";
import { uploadDocumentFile } from "../upload";
import { CoverFields, inputClass } from "./UploadForm";

// Several files at once, for loading a trainer's paperwork in one sitting
// (Karl, 8 Dec 2026). Each file gets a row with a guessed type, which can be
// changed before anything uploads. Rows upload one after another; a row that
// fails keeps its file and says why, and the rest carry on.

interface Row {
  id: number;
  file: File;
  typeId: string;
  customLabel: string;
  expiryDate: string;
  covers: CoverInput[];
  status: "ready" | "uploading" | "done" | "error";
  message?: string;
}

let nextId = 1;

export default function BulkUpload({ trainerId, documentTypes }: { trainerId: string; documentTypes: DocumentType[] }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);

  const fallbackType = documentTypes.find((t) => t.key === OTHER_TYPE_KEY)?.id ?? documentTypes[0]?.id ?? "";
  const set = (id: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  function addFiles(files: FileList | null) {
    if (!files) return;
    const added = Array.from(files).map((file): Row => {
      const guess = guessDocumentTypes(file.name, documentTypes);
      return {
        id: nextId++,
        file,
        typeId: guess.primary ?? fallbackType,
        customLabel: "",
        expiryDate: "",
        covers: guess.alsoCovers ? [{ documentTypeId: guess.alsoCovers, expiryDate: "" }] : [],
        status: "ready",
      };
    });
    setRows((rs) => [...rs, ...added]);
  }

  async function uploadAll() {
    setRunning(true);
    for (const row of rows) {
      if (row.status === "done") continue;
      set(row.id, { status: "uploading", message: undefined });
      const result = await uploadDocumentFile(
        { trainerId, documentTypeId: row.typeId, customLabel: row.customLabel, expiryDate: row.expiryDate, alsoCovers: row.covers },
        row.file,
      );
      set(row.id, result.status === "success" ? { status: "done" } : { status: "error", message: result.message });
    }
    setRunning(false);
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="press self-start rounded-full bg-fill px-4 py-2 text-sm font-semibold text-foreground">
        Upload several files
      </button>
    );
  }

  const left = rows.filter((r) => r.status !== "done").length;
  return (
    <div className="rounded-2xl border border-black/5 bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]">
      <h2 className="text-sm font-semibold text-foreground">Upload several files</h2>
      <p className="mt-1 text-sm text-secondary-label">
        Choose all the files at once. Each one gets a guess at what it is from its name; check the type and expiry
        date on each before uploading.
      </p>
      <input
        type="file"
        multiple
        accept={ALLOWED_EXTENSIONS.join(",")}
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
        className="mt-3 block w-full text-sm text-secondary-label file:mr-3 file:rounded-full file:border-0 file:bg-fill file:px-4 file:py-2 file:text-sm file:font-semibold file:text-foreground"
      />

      <ul className="mt-4 flex flex-col gap-3">
        {rows.map((row) => {
          const type = documentTypes.find((t) => t.id === row.typeId);
          const locked = row.status === "done" || row.status === "uploading";
          return (
            <li key={row.id} className="rounded-xl bg-fill/40 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 truncate text-sm font-semibold text-foreground">{row.file.name}</p>
                <span className="shrink-0 text-xs font-semibold">
                  {row.status === "done" && <span className="text-green-700">Uploaded</span>}
                  {row.status === "uploading" && <span className="text-secondary-label">Uploading...</span>}
                  {row.status === "ready" && (
                    <button type="button" onClick={() => setRows((rs) => rs.filter((r) => r.id !== row.id))} className="text-secondary-label hover:text-foreground">
                      Remove
                    </button>
                  )}
                </span>
              </div>
              {row.status === "error" && <p className="mt-1 text-sm text-red-600">{row.message}</p>}
              {!locked && (
                <>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <select
                      aria-label={`Type of ${row.file.name}`}
                      value={row.typeId}
                      onChange={(e) => set(row.id, { typeId: e.target.value, covers: [] })}
                      className={inputClass}
                    >
                      {documentTypes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    {type?.key === OTHER_TYPE_KEY && (
                      <input
                        placeholder="Document name, e.g. Blue Card"
                        value={row.customLabel}
                        onChange={(e) => set(row.id, { customLabel: e.target.value })}
                        className={inputClass}
                      />
                    )}
                    {type?.expiry_rule !== "none" && (
                      <input
                        type="date"
                        aria-label={`${type?.label ?? "Document"} expiry date`}
                        value={row.expiryDate}
                        onChange={(e) => set(row.id, { expiryDate: e.target.value })}
                        className={inputClass}
                      />
                    )}
                  </div>
                  {type?.key !== OTHER_TYPE_KEY && (
                    <CoverFields
                      documentTypes={documentTypes}
                      primaryTypeId={row.typeId}
                      covers={row.covers}
                      onChange={(covers) => set(row.id, { covers })}
                    />
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={running || left === 0}
          onClick={uploadAll}
          className="press rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {running ? "Uploading..." : left > 0 ? `Upload ${left} file${left === 1 ? "" : "s"}` : "All uploaded"}
        </button>
        <button
          type="button"
          disabled={running}
          onClick={() => {
            setOpen(false);
            setRows([]);
          }}
          className="press rounded-full bg-fill px-4 py-2 text-sm font-semibold text-foreground disabled:opacity-50"
        >
          {rows.length > 0 && left === 0 ? "Done" : "Cancel"}
        </button>
      </div>
    </div>
  );
}
