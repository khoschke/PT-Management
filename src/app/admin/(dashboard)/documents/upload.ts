// The one upload path, used by the single form and the bulk upload alike. The
// file goes straight from the browser to storage, never through a server
// action: those refuse anything over 1 MB, which is what crashed the page on
// bigger scans (8 Dec 2026).

import { DOCUMENTS_BUCKET, validateFile } from "@/lib/documents";
import { createClient } from "@/lib/supabase/client";
import { prepareDocumentUpload, recordUploadedDocument } from "./actions";
import type { DocumentFormState, UploadInput } from "./state";

export type UploadFields = Omit<UploadInput, "fileName" | "fileSize" | "mimeType">;

export async function uploadDocumentFile(fields: UploadFields, file: File | undefined | null): Promise<DocumentFormState> {
  if (!file || file.size === 0) {
    return { status: "error", message: "Choose a file to upload.", fieldErrors: { file: "Choose a file to upload." } };
  }
  const fileError = validateFile(file);
  if (fileError) return { status: "error", message: fileError, fieldErrors: { file: fileError } };

  const input: UploadInput = { ...fields, fileName: file.name, fileSize: file.size, mimeType: file.type };
  try {
    const prepared = await prepareDocumentUpload(input);
    if (!prepared.ok) return prepared.state;
    const { error } = await createClient()
      .storage.from(DOCUMENTS_BUCKET)
      .upload(prepared.objectPath, file, { contentType: file.type || "application/octet-stream", upsert: false });
    if (error) return { status: "error", message: "The file didn't upload. Check your connection and try again." };
    return await recordUploadedDocument({ ...input, objectPath: prepared.objectPath });
  } catch {
    return { status: "error", message: "Something went wrong uploading that file. Please try again." };
  }
}
