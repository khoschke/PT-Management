// Upload form state, shared by the trainer self-service page and the manager's
// per-trainer view. Kept out of actions.ts because a "use server" file may only
// export async functions.

export interface DocumentFormState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
}

export const initialDocumentFormState: DocumentFormState = { status: "idle" };

// What the upload form sends the server: the form fields and the file's
// details, never the file itself (it goes straight to storage).
export interface UploadInput {
  trainerId: string;
  documentTypeId: string;
  customLabel: string;
  expiryDate: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  /**
   * Other types the same file covers, each with its own expiry (0028). A
   * First Aid and CPR certificate is one file, two documents.
   */
  alsoCovers?: CoverInput[];
}

export interface CoverInput {
  documentTypeId: string;
  expiryDate: string;
}

/** Fixing a document's details without uploading it again. */
export interface DocumentDetailsInput {
  documentTypeId: string;
  customLabel: string;
  expiryDate: string;
}
