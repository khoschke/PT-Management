// Copies verified documents into the gym's Google Drive, filed under the
// trainer's name (see layout.ts for the folders). Runs straight after a
// document is verified, and from the daily drive-sync cron, which also
// catches up anything verified before the Drive was connected and retries
// anything that failed.
//
// One-way and add-only: it never moves, renames or deletes anything in the
// Drive. The portal stays the master copy. Each file is copied once; the Drive
// file id is kept on every row that shares the file (0029).

import { createAdminClient } from "@/lib/supabase/admin";
import { DOCUMENTS_BUCKET } from "@/lib/documents";
import { driveEnabled, folderIn, PT_ROOT_FOLDER_ID, uploadFile } from "./google";
import { cleanName, driveFileName, driveFolderPath } from "./layout";

interface Row {
  id: string;
  trainer_id: string;
  file_path: string;
  file_name: string;
  mime_type: string;
  custom_label: string | null;
  expiry_date: string | null;
  uploaded_at: string;
  drive_file_id: string | null;
  trainer: { name: string } | null;
  document_type: { key: string | null; label: string; sort_order: number } | null;
}

export interface DriveSyncResult {
  skipped?: string;
  copied: number;
  linked: number;
  failed: number;
  remaining: number;
}

export interface DriveSyncOptions {
  /** Only this file (after a verify). Omit to catch up everything outstanding. */
  only?: { trainerId: string; filePath: string };
  /** Stop starting new files after this many milliseconds. */
  budgetMs?: number;
}

export async function syncVerifiedDocuments(options: DriveSyncOptions = {}): Promise<DriveSyncResult> {
  const result: DriveSyncResult = { copied: 0, linked: 0, failed: 0, remaining: 0 };
  if (!driveEnabled) return { ...result, skipped: "Google Drive not configured" };

  const started = Date.now();
  const budget = options.budgetMs ?? 45_000;
  const supabase = createAdminClient();

  let query = supabase
    .from("trainer_documents")
    .select(
      "id, trainer_id, file_path, file_name, mime_type, custom_label, expiry_date, uploaded_at, drive_file_id, trainer:trainers(name), document_type:document_types(key, label, sort_order)",
    )
    .eq("status", "verified");
  if (options.only) {
    query = query.eq("trainer_id", options.only.trainerId).eq("file_path", options.only.filePath);
  }
  const { data, error } = await query.returns<Row[]>();
  if (error) throw new Error(`Could not load documents: ${error.message}`);

  // Group the rows by the file they share.
  const groups = new Map<string, Row[]>();
  for (const row of data ?? []) {
    const key = `${row.trainer_id}::${row.file_path}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  const folders = new Map<string, Promise<string>>();
  const folder = (parent: string, name: string) => {
    const key = `${parent}/${name}`;
    if (!folders.has(key)) folders.set(key, folderIn(parent, name));
    return folders.get(key)!;
  };

  for (const rows of groups.values()) {
    const missing = rows.filter((r) => !r.drive_file_id);
    if (missing.length === 0) continue;

    // A file already in the Drive that has picked up another type since:
    // point the new row at the same copy rather than uploading it twice.
    const existing = rows.find((r) => r.drive_file_id)?.drive_file_id;
    if (existing) {
      await mark(missing, { drive_file_id: existing });
      result.linked += missing.length;
      continue;
    }

    if (Date.now() - started > budget) {
      result.remaining += 1;
      continue;
    }

    const sorted = [...rows].sort(
      (a, b) => (a.document_type?.sort_order ?? 0) - (b.document_type?.sort_order ?? 0),
    );
    const first = sorted[0];
    try {
      const trainerName = cleanName(first.trainer?.name ?? "") || "Unknown trainer";
      let parent = await folder(PT_ROOT_FOLDER_ID, trainerName);
      for (const name of driveFolderPath(first.document_type?.key ?? null)) {
        parent = await folder(parent, name);
      }

      const { data: blob, error: downloadError } = await supabase.storage
        .from(DOCUMENTS_BUCKET)
        .download(first.file_path);
      if (downloadError || !blob) throw new Error(`Could not read the file: ${downloadError?.message}`);

      const name = driveFileName({
        labels: sorted.map((r) => r.document_type?.label ?? "Document"),
        customLabel: sorted.find((r) => r.custom_label)?.custom_label ?? null,
        expiryDates: sorted.map((r) => r.expiry_date),
        fileName: first.file_name,
        uploadedOn: first.uploaded_at.slice(0, 10),
      });
      const id = await uploadFile(parent, name, first.mime_type || "application/octet-stream", await blob.arrayBuffer());
      await mark(rows, { drive_file_id: id });
      result.copied += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("Drive copy failed", first.file_path, message);
      await mark(rows, { drive_sync_error: message.slice(0, 500) });
      result.failed += 1;
    }
  }
  return result;

  async function mark(rows: Row[], fields: { drive_file_id?: string; drive_sync_error?: string }) {
    const update = fields.drive_file_id
      ? { drive_file_id: fields.drive_file_id, drive_synced_at: new Date().toISOString(), drive_sync_error: null }
      : { drive_sync_error: fields.drive_sync_error };
    const { error: markError } = await supabase
      .from("trainer_documents")
      .update(update)
      .in(
        "id",
        rows.map((r) => r.id),
      );
    if (markError) console.error("Could not record the Drive copy", markError);
  }
}
