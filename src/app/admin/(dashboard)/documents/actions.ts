"use server";

import { after } from "next/server";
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
import { actorFor } from "@/lib/actor";
import { syncVerifiedDocuments } from "@/lib/drive/sync";
import {
  sendDocumentRejectedTrainer,
  sendDocumentUploadedManagerNotification,
  sendOwnerActionNotice,
} from "@/lib/email";
import type { DocumentType, Trainer, TrainerDocument } from "@/lib/types";
import type { CoverInput, DocumentDetailsInput, DocumentFormState, UploadInput } from "./state";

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


const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ALSO_COVERS = 3;

type Resolved =
  | { ok: false; message: string; field: string }
  | { ok: true; docType: DocumentType; customLabel: string | null; expiryDate: string | null };

// A type, its "Other" name and its expiry date, checked against the type's
// rules. Shared by uploading, editing and adding another type to a file.
async function resolveType(
  supabase: Awaited<ReturnType<typeof createClient>>,
  typeId: string,
  rawLabel: string | null | undefined,
  rawExpiry: string | null | undefined,
  fields = { type: "documentTypeId", label: "customLabel", expiry: "expiryDate" },
): Promise<Resolved> {
  if (!z.string().uuid().safeParse(typeId).success) return { ok: false, message: "Pick a document type.", field: fields.type };
  const { data: docType } = await supabase.from("document_types").select("*").eq("id", typeId).maybeSingle<DocumentType>();
  if (!docType) return { ok: false, message: "That document type no longer exists.", field: fields.type };

  // "Other" needs a human-readable label; nothing else uses one.
  let customLabel: string | null = null;
  if (docType.key === OTHER_TYPE_KEY) {
    const label = (rawLabel ?? "").trim().slice(0, 120);
    if (!label) return { ok: false, message: "Give this document a name, e.g. Blue Card.", field: fields.label };
    customLabel = label;
  }

  const expiry = (rawExpiry ?? "").trim() || null;
  if (expiry && (!DATE_RE.test(expiry) || Number.isNaN(Date.parse(`${expiry}T00:00:00Z`)))) {
    return { ok: false, message: "Enter a valid date.", field: fields.expiry };
  }
  if (docType.expiry_rule === "required" && !expiry) {
    return { ok: false, message: `${docType.label} needs an expiry date.`, field: fields.expiry };
  }
  return { ok: true, docType, customLabel, expiryDate: docType.expiry_rule === "none" ? null : expiry };
}

function labelOf(docType: Pick<DocumentType, "label">, customLabel: string | null): string {
  return customLabel ? `${docType.label}: ${customLabel}` : docType.label;
}

async function trainerRecord(supabase: Awaited<ReturnType<typeof createClient>>, trainerId: string) {
  const { data } = await supabase
    .from("trainers")
    .select("name, email")
    .eq("id", trainerId)
    .maybeSingle<Pick<Trainer, "name" | "email">>();
  return data;
}

async function trySend(fn: () => Promise<void>) {
  try {
    await fn();
  } catch (e) {
    console.error("Document email failed", e);
  }
}

type Checked =
  | { ok: false; state: DocumentFormState }
  | {
      ok: true;
      isManager: boolean;
      userId: string;
      docType: DocumentType;
      customLabel: string | null;
      expiryDate: string | null;
      covers: { docType: DocumentType; expiryDate: string | null }[];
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
  const primary = await resolveType(supabase, parsed.data.documentTypeId, parsed.data.customLabel, parsed.data.expiryDate);
  if (!primary.ok) return fail(primary.message, { [primary.field]: primary.message });

  // Other types the same file covers, e.g. CPR on a First Aid certificate.
  const covers: { docType: DocumentType; expiryDate: string | null }[] = [];
  const seen = new Set([primary.docType.id]);
  for (const [i, cover] of (input.alsoCovers ?? []).slice(0, MAX_ALSO_COVERS).entries()) {
    const fields = { type: `cover${i}Type`, label: `cover${i}Type`, expiry: `cover${i}Expiry` };
    const r = await resolveType(supabase, cover.documentTypeId, null, cover.expiryDate, fields);
    if (!r.ok) return fail(r.message, { [r.field]: r.message });
    if (r.docType.key === OTHER_TYPE_KEY) {
      return fail("Upload an \"Other\" document on its own.", { [fields.type]: "Upload an \"Other\" document on its own." });
    }
    if (seen.has(r.docType.id)) return fail("Each type only needs listing once.", { [fields.type]: "Already listed." });
    seen.add(r.docType.id);
    covers.push({ docType: r.docType, expiryDate: r.expiryDate });
  }

  return {
    ok: true,
    isManager,
    userId: user.id,
    docType: primary.docType,
    customLabel: primary.customLabel,
    expiryDate: primary.expiryDate,
    covers,
  };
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

  const { isManager, userId, docType, customLabel, expiryDate, covers } = checked;

  // Manager uploads are trusted and verified on the spot; trainer uploads land
  // as pending for the manager to review.
  const verifiedFields = isManager
    ? { status: "verified" as const, verified_by: userId, verified_at: new Date().toISOString() }
    : { status: "pending" as const };

  // One row per type the file covers, all sharing the one stored file.
  const fileFields = {
    trainer_id: input.trainerId,
    file_path: input.objectPath,
    file_name: input.fileName,
    file_size: storedSize,
    mime_type: (stored.metadata?.mimetype as string | undefined) || input.mimeType || "application/octet-stream",
    uploaded_by: userId,
    ...verifiedFields,
  };
  const { error: insertError } = await supabase.from("trainer_documents").insert([
    { ...fileFields, document_type_id: docType.id, custom_label: customLabel, expiry_date: expiryDate },
    ...covers.map((c) => ({ ...fileFields, document_type_id: c.docType.id, custom_label: null, expiry_date: c.expiryDate })),
  ]);

  if (insertError) {
    // Roll the orphaned file back so storage doesn't collect dead objects.
    await removeObject();
    console.error("Document insert failed", insertError);
    return errorState("Something went wrong saving that document.");
  }

  // Tell the manager a trainer-uploaded document is waiting for review.
  if (!isManager && process.env.PT_MANAGER_EMAIL) {
    const managerEmail = process.env.PT_MANAGER_EMAIL;
    const trainer = await trainerRecord(supabase, input.trainerId);
    const label = [labelOf(docType, customLabel), ...covers.map((c) => c.docType.label)].join(" + ");
    const expiryDates = [
      expiryDate && covers.length ? `${docType.label} ${expiryDate}` : expiryDate,
      ...covers.map((c) => (c.expiryDate ? `${c.docType.label} ${c.expiryDate}` : null)),
    ].filter((d): d is string => !!d);
    await trySend(() =>
      sendDocumentUploadedManagerNotification(managerEmail, {
        trainerId: input.trainerId,
        trainerName: trainer?.name ?? "A trainer",
        documentLabel: label,
        expiryDates,
      }),
    );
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

  // One file can back several documents (First Aid and CPR on one
  // certificate). Only remove it when the last of them goes.
  const { count } = await supabase
    .from("trainer_documents")
    .select("id", { count: "exact", head: true })
    .eq("file_path", doc.file_path);
  if (!count) await supabase.storage.from(DOCUMENTS_BUCKET).remove([doc.file_path]);
  revalidateDocumentViews(doc.trainer_id);
  return { ok: true };
}

// Manager marks a document verified. RLS restricts the update to managers, and
// the explicit check here means that's stated in both places: a trainer must
// never be able to sign off their own compliance document. Anything else still
// pending on the same file (CPR on a First Aid certificate) is verified with
// it: it's the same piece of paper.
export async function verifyDocument(documentId: string) {
  if (!(await callerIsManager())) return { ok: false };

  const user = await getCurrentUser();
  const supabase = await createClient();
  const fields = {
    status: "verified" as const,
    verified_by: user?.id ?? null,
    verified_at: new Date().toISOString(),
    rejection_reason: null,
  };
  const { data: doc, error } = await supabase
    .from("trainer_documents")
    .update(fields)
    .eq("id", documentId)
    .select("trainer_id, file_path")
    .maybeSingle<Pick<TrainerDocument, "trainer_id" | "file_path">>();

  if (error || !doc) {
    console.error("Verify document failed", error);
    return { ok: false };
  }
  await supabase
    .from("trainer_documents")
    .update(fields)
    .eq("trainer_id", doc.trainer_id)
    .eq("file_path", doc.file_path)
    .eq("status", "pending");
  revalidateDocumentViews(doc.trainer_id);
  // Copy it into the trainer's Google Drive folder once the response has gone,
  // so verifying never waits on Google. The daily cron retries any failure.
  after(async () => {
    try {
      await syncVerifiedDocuments({ only: { trainerId: doc.trainer_id, filePath: doc.file_path } });
    } catch (err) {
      console.error("Drive copy after verify failed", err);
    }
  });
  return { ok: true };
}

// Manager (or an owner) rejects a document, with an optional reason. The
// trainer is emailed the reason, who rejected it, and a link to upload a
// replacement. Anything else pending on the same file goes with it.
export async function rejectDocument(documentId: string, reason: string) {
  if (!(await callerIsManager())) return { ok: false };

  const user = await getCurrentUser();
  const actor = actorFor(user?.profile);
  const supabase = await createClient();
  const fields = {
    status: "rejected" as const,
    verified_by: user?.id ?? null,
    verified_at: new Date().toISOString(),
    rejection_reason: reason.trim().slice(0, 500) || null,
  };
  type Row = Pick<TrainerDocument, "trainer_id" | "file_path" | "document_type_id" | "custom_label"> & {
    document_type: { label: string } | null;
  };
  const cols = "trainer_id, file_path, document_type_id, custom_label, document_type:document_types(label)";
  const { data: doc, error } = await supabase
    .from("trainer_documents")
    .update(fields)
    .eq("id", documentId)
    .select(cols)
    .maybeSingle<Row>();

  if (error || !doc) {
    console.error("Reject document failed", error);
    return { ok: false };
  }
  const { data: siblings } = await supabase
    .from("trainer_documents")
    .update(fields)
    .eq("trainer_id", doc.trainer_id)
    .eq("file_path", doc.file_path)
    .eq("status", "pending")
    .select(cols)
    .returns<Row[]>();

  const label = [doc, ...(siblings ?? [])]
    .map((d) => (d.custom_label ? `${d.document_type?.label ?? "Document"}: ${d.custom_label}` : (d.document_type?.label ?? "Document")))
    .join(" + ");
  const trainer = await trainerRecord(supabase, doc.trainer_id);
  if (trainer?.email) {
    await trySend(() =>
      sendDocumentRejectedTrainer(trainer.email as string, {
        trainerName: trainer.name,
        documentTypeId: doc.document_type_id,
        documentLabel: label,
        reason: fields.rejection_reason,
        rejectedBy: actor.signature,
      }),
    );
  }
  const managerEmail = process.env.PT_MANAGER_EMAIL;
  if (actor.isOwner && managerEmail) {
    await trySend(() =>
      sendOwnerActionNotice(managerEmail, {
        ownerName: actor.name,
        what: "rejected a document",
        rows: [
          ["Trainer", trainer?.name ?? "A trainer"],
          ["Document", label],
          ["Reason", fields.rejection_reason ?? "No reason given"],
        ],
        path: `/admin/compliance/${doc.trainer_id}`,
      }),
    );
  }
  revalidateDocumentViews(doc.trainer_id);
  return { ok: true };
}

// Fix a document's type, name or expiry without uploading it again. The PT
// Manager can fix anything; a trainer only their own, while it's still pending
// (RLS says the same: trainer_documents_update_own_pending, 0028).
export async function updateDocumentDetails(documentId: string, input: DocumentDetailsInput): Promise<DocumentFormState> {
  const user = await getCurrentUser();
  if (!user?.profile) return errorState("You need to be signed in.");
  const isManager = hasManagerAccess(user.profile.role);
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("trainer_documents")
    .select("id, trainer_id, status")
    .eq("id", documentId)
    .maybeSingle<Pick<TrainerDocument, "id" | "trainer_id" | "status">>();
  if (!doc) return errorState("That document couldn't be found.");
  if (!isManager && (doc.trainer_id !== user.profile.trainer_id || doc.status !== "pending")) {
    return errorState("Once a document has been reviewed, ask the PT Manager to change it, or upload a new one.");
  }

  const r = await resolveType(supabase, input.documentTypeId, input.customLabel, input.expiryDate);
  if (!r.ok) return errorState(r.message, { [r.field]: r.message });

  const { data: updated, error } = await supabase
    .from("trainer_documents")
    .update({ document_type_id: r.docType.id, custom_label: r.customLabel, expiry_date: r.expiryDate })
    .eq("id", documentId)
    .select("id")
    .maybeSingle();
  if (error || !updated) {
    console.error("Update document failed", error);
    return errorState("Couldn't save those changes. Please try again.");
  }
  revalidateDocumentViews(doc.trainer_id);
  return { status: "success" };
}

// The same file also covers another type, e.g. CPR on a First Aid certificate
// that was filed as First Aid only. Adds a document sharing the file.
export async function addDocumentCoverage(documentId: string, cover: CoverInput): Promise<DocumentFormState> {
  const user = await getCurrentUser();
  if (!user?.profile) return errorState("You need to be signed in.");
  const isManager = hasManagerAccess(user.profile.role);
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("trainer_documents")
    .select("*")
    .eq("id", documentId)
    .maybeSingle<TrainerDocument>();
  if (!doc) return errorState("That document couldn't be found.");
  if (!isManager && doc.trainer_id !== user.profile.trainer_id) return errorState("You can only change your own documents.");

  const r = await resolveType(supabase, cover.documentTypeId, null, cover.expiryDate);
  if (!r.ok) return errorState(r.message, { [r.field]: r.message });
  if (r.docType.key === OTHER_TYPE_KEY) return errorState("Upload an \"Other\" document on its own.");

  const { count } = await supabase
    .from("trainer_documents")
    .select("id", { count: "exact", head: true })
    .eq("file_path", doc.file_path)
    .eq("document_type_id", r.docType.id);
  if (count) return errorState(`This file is already filed as ${r.docType.label}.`);

  const { error } = await supabase.from("trainer_documents").insert({
    trainer_id: doc.trainer_id,
    document_type_id: r.docType.id,
    custom_label: null,
    file_path: doc.file_path,
    file_name: doc.file_name,
    file_size: doc.file_size,
    mime_type: doc.mime_type,
    expiry_date: r.expiryDate,
    uploaded_by: user.id,
    ...(isManager
      ? { status: "verified" as const, verified_by: user.id, verified_at: new Date().toISOString() }
      : { status: "pending" as const }),
  });
  if (error) {
    console.error("Add coverage failed", error);
    return errorState("Couldn't save that. Please try again.");
  }

  if (!isManager) {
    const managerEmail = process.env.PT_MANAGER_EMAIL;
    const trainer = await trainerRecord(supabase, doc.trainer_id);
    if (managerEmail) {
      await trySend(() =>
        sendDocumentUploadedManagerNotification(managerEmail, {
          trainerId: doc.trainer_id,
          trainerName: trainer?.name ?? "A trainer",
          documentLabel: `${r.docType.label} (added to ${doc.file_name})`,
          expiryDates: r.expiryDate ? [r.expiryDate] : [],
        }),
      );
    }
  }
  revalidateDocumentViews(doc.trainer_id);
  return { status: "success" };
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
