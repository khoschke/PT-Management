"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { callerIsManager, getCurrentUser, hasManagerAccess } from "@/lib/auth";
import {
  DOCUMENTS_BUCKET,
  MAX_FILE_BYTES,
  OTHER_TYPE_KEY,
  validateFile,
} from "@/lib/documents";
import { sendDocumentUploadedManagerNotification } from "@/lib/email";
import type { DocumentType, Trainer, TrainerDocument } from "@/lib/types";
import type { DocumentFormState, UploadInput } from "./state";

const uploadSchema = z.object({
  trainerId: z.string().uuid("Pick a trainer."),
  documentTypeId: z.string().uuid("Pick a document type."),
  customLabel: z.string().trim().max(120).optional().or(z.literal("")),
  expiryDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.")
    .optional()
    .or(z.literal("")),
});

function errorState(message: string, fieldErrors?: Record<string, string>): DocumentFormState {
  return { status: "error", message, fieldErrors };
}

// Turn "Cert IV - Personal Training.pdf" into a storage-safe file name while
// keeping enough of the original that a download is recognisable.
function safeFileName(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/_+/g, "_");
  return cleaned.slice(-120) || "document";
}

function revalidateDocumentViews(trainerId: string) {
  revalidatePath("/admin/documents");
  revalidatePath("/admin/compliance");
  revalidatePath(`/admin/compliance/${trainerId}`);
}

// Uploading is three steps, so the file itself never passes through a server
// action (Karl, 8 Dec 2026). Server actions refuse a body over 1 MB by default
// and Vercel refuses one over about 4.5 MB, so anything bigger than a small
// scan crashed the page. Now:
//   1. prepareDocumentUpload checks the form and the file's details and
//      returns where to put it;
//   2. the browser uploads the file straight to Supabase Storage, under the
//      same storage policies as before (a trainer only into their own folder);
//   3. recordUploadedDocument checks the file really landed there at the size
//      claimed, then saves the row (and removes the file if that fails).


type Checked =
  | { ok: false; state: DocumentFormState }
  | {
      ok: true;
      isManager: boolean;
      userId: string;
      docType: DocumentType;
      customLabel: string | null;
      expiryDate: string | null;
    };

async function checkUpload(input: UploadInput): Promise<Checked> {
  const fail = (message: string, fieldErrors?: Record<string, string>): Checked => ({
    ok: false,
    state: errorState(message, fieldErrors),
  });

  const user = await getCurrentUser();
  if (!user?.profile) return fail("You need to be signed in to upload.");
  const isManager = hasManagerAccess(user.profile.role);

  const parsed = uploadSchema.safeParse({
    trainerId: input.trainerId ?? "",
    documentTypeId: input.documentTypeId ?? "",
    customLabel: input.customLabel ?? "",
    expiryDate: input.expiryDate ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]?.toString();
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return fail("Please check the highlighted fields.", fieldErrors);
  }

  // A trainer may only upload to their own folder. RLS enforces this too, but
  // failing early gives a clean message instead of a storage permission error.
  if (!isManager && parsed.data.trainerId !== user.profile.trainer_id) {
    return fail("You can only upload your own documents.");
  }

  if (!input.fileName || !input.fileSize) {
    return fail("Choose a file to upload.", { file: "Choose a file to upload." });
  }
  const fileError = validateFile({ name: input.fileName, size: input.fileSize, type: input.mimeType ?? "" });
  if (fileError) return fail(fileError, { file: fileError });

  const supabase = await createClient();
  const { data: docType } = await supabase
    .from("document_types")
    .select("*")
    .eq("id", parsed.data.documentTypeId)
    .maybeSingle<DocumentType>();
  if (!docType) return fail("That document type no longer exists.");

  // "Other" needs a human-readable label; nothing else uses one.
  let customLabel: string | null = null;
  if (docType.key === OTHER_TYPE_KEY) {
    const label = parsed.data.customLabel?.trim();
    if (!label) {
      return fail("Give this document a name.", { customLabel: "Give this document a name, e.g. Blue Card." });
    }
    customLabel = label;
  }

  // Apply the type's expiry rule.
  const rawExpiry = parsed.data.expiryDate?.trim() || null;
  let expiryDate: string | null = null;
  if (docType.expiry_rule === "required") {
    if (!rawExpiry) {
      return fail("This document needs an expiry date.", { expiryDate: "This document needs an expiry date." });
    }
    expiryDate = rawExpiry;
  } else if (docType.expiry_rule === "optional") {
    expiryDate = rawExpiry;
  }

  return { ok: true, isManager, userId: user.id, docType, customLabel, expiryDate };
}

/** Step 1: check the form, and say where the browser should put the file. */
export async function prepareDocumentUpload(
  input: UploadInput,
): Promise<{ ok: true; objectPath: string } | { ok: false; state: DocumentFormState }> {
  const checked = await checkUpload(input);
  if (!checked.ok) return checked;
  // Namespaced by trainer id so the storage policies can scope access. A random
  // prefix keeps same-named uploads from clobbering each other.
  return { ok: true, objectPath: `${input.trainerId}/${crypto.randomUUID()}_${safeFileName(input.fileName)}` };
}

/** Step 3: the file is in storage; check it and save the document. */
export async function recordUploadedDocument(input: UploadInput & { objectPath: string }): Promise<DocumentFormState> {
  const checked = await checkUpload(input);
  const supabase = await createClient();
  const removeObject = () => supabase.storage.from(DOCUMENTS_BUCKET).remove([input.objectPath]);

  if (!checked.ok) {
    await removeObject();
    return checked.state;
  }

  // The path must be this trainer's folder, one level deep, as step 1 made it.
  const [folder, objectName, ...rest] = (input.objectPath ?? "").split("/");
  if (folder !== input.trainerId || !objectName || rest.length > 0) {
    return errorState("Something went wrong uploading that file.");
  }

  // Confirm the file is really there, and no bigger than allowed.
  const { data: listed } = await supabase.storage.from(DOCUMENTS_BUCKET).list(folder, { search: objectName, limit: 10 });
  const stored = listed?.find((o) => o.name === objectName);
  const storedSize = Number(stored?.metadata?.size ?? 0);
  if (!stored) return errorState("The file didn't finish uploading. Please try again.");
  if (storedSize === 0 || storedSize > MAX_FILE_BYTES) {
    await removeObject();
    return errorState(validateFile({ name: input.fileName, size: storedSize, type: input.mimeType }) ?? "That file couldn't be used.");
  }

  const { isManager, userId, docType, customLabel, expiryDate } = checked;

  // Manager uploads are trusted and verified on the spot; trainer uploads land
  // as pending for the manager to review.
  const verifiedFields = isManager
    ? { status: "verified" as const, verified_by: userId, verified_at: new Date().toISOString() }
    : { status: "pending" as const };

  const { error: insertError } = await supabase.from("trainer_documents").insert({
    trainer_id: input.trainerId,
    document_type_id: docType.id,
    custom_label: customLabel,
    file_path: input.objectPath,
    file_name: input.fileName,
    file_size: storedSize,
    mime_type: (stored.metadata?.mimetype as string | undefined) || input.mimeType || "application/octet-stream",
    expiry_date: expiryDate,
    uploaded_by: userId,
    ...verifiedFields,
  });

  if (insertError) {
    // Roll the orphaned file back so storage doesn't collect dead objects.
    await removeObject();
    console.error("Document insert failed", insertError);
    return errorState("Something went wrong saving that document.");
  }

  // Tell the manager a trainer-uploaded document is waiting for review.
  if (!isManager && process.env.PT_MANAGER_EMAIL) {
    const { data: trainer } = await supabase
      .from("trainers")
      .select("name")
      .eq("id", input.trainerId)
      .maybeSingle<Pick<Trainer, "name">>();
    const label = customLabel ? `${docType.label}: ${customLabel}` : docType.label;
    try {
      await sendDocumentUploadedManagerNotification(process.env.PT_MANAGER_EMAIL, {
        trainerName: trainer?.name ?? "A trainer",
        documentLabel: label,
        expiryDate,
      });
    } catch (e) {
      console.error("Document notification failed", e);
    }
  }

  revalidateDocumentViews(input.trainerId);
  return { status: "success" };
}

export async function deleteDocument(documentId: string) {
  const supabase = await createClient();

  // Read first so we know the storage path and can revalidate the right trainer.
  const { data: doc } = await supabase
    .from("trainer_documents")
    .select("id, trainer_id, file_path")
    .eq("id", documentId)
    .maybeSingle<Pick<TrainerDocument, "id" | "trainer_id" | "file_path">>();
  if (!doc) return { ok: false };

  const { error } = await supabase.from("trainer_documents").delete().eq("id", documentId);
  if (error) {
    console.error("Document delete failed", error);
    return { ok: false };
  }

  await supabase.storage.from(DOCUMENTS_BUCKET).remove([doc.file_path]);
  revalidateDocumentViews(doc.trainer_id);
  return { ok: true };
}

// Manager marks a document verified. RLS restricts the update to managers, and
// the explicit check here means that's stated in both places: a trainer must
// never be able to sign off their own compliance document.
export async function verifyDocument(documentId: string) {
  if (!(await callerIsManager())) return { ok: false };

  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data: doc, error } = await supabase
    .from("trainer_documents")
    .update({
      status: "verified",
      verified_by: user?.id ?? null,
      verified_at: new Date().toISOString(),
      rejection_reason: null,
    })
    .eq("id", documentId)
    .select("trainer_id")
    .maybeSingle<Pick<TrainerDocument, "trainer_id">>();

  if (error || !doc) {
    console.error("Verify document failed", error);
    return { ok: false };
  }
  revalidateDocumentViews(doc.trainer_id);
  return { ok: true };
}

// Manager rejects a document, with an optional reason shown back to the trainer.
export async function rejectDocument(documentId: string, reason: string) {
  if (!(await callerIsManager())) return { ok: false };

  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data: doc, error } = await supabase
    .from("trainer_documents")
    .update({
      status: "rejected",
      verified_by: user?.id ?? null,
      verified_at: new Date().toISOString(),
      rejection_reason: reason.trim().slice(0, 500) || null,
    })
    .eq("id", documentId)
    .select("trainer_id")
    .maybeSingle<Pick<TrainerDocument, "trainer_id">>();

  if (error || !doc) {
    console.error("Reject document failed", error);
    return { ok: false };
  }
  revalidateDocumentViews(doc.trainer_id);
  return { ok: true };
}

// A short-lived signed URL for viewing/downloading a document. RLS on the
// select decides whether the caller may see this row at all, so an unauthorised
// request simply finds no document.
export async function getDocumentDownloadUrl(documentId: string): Promise<{ url: string | null }> {
  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("trainer_documents")
    .select("file_path")
    .eq("id", documentId)
    .maybeSingle<Pick<TrainerDocument, "file_path">>();
  if (!doc) return { url: null };

  const { data, error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(doc.file_path, 60);
  if (error) {
    console.error("Signed URL failed", error);
    return { url: null };
  }
  return { url: data.signedUrl };
}
