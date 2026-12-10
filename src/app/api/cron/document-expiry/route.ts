// Daily check for compliance documents approaching or past their expiry date.
// Sends reminders to both the trainer and the PT Manager at 60, 30 and 7 days
// out, then a daily alert once a document has lapsed, until a replacement with a
// later expiry is uploaded. Triggered by Vercel Cron (see vercel.json).
//
// The trainer and the PT Manager get separate emails: the trainer's links
// straight to the upload for that document, so they renew it themselves.
//
// On Mondays, while the PT Manager has it switched on (compliance_settings,
// 0028), each trainer with a login who is missing a required document, or had
// one rejected, gets one email listing them, each with its own upload link.
//
// A no-op if email isn't configured, so the rest of the app is unaffected.
// Idempotent: every reminder sent is logged in document_reminders, so running
// the cron more than once a day never double-sends.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  brisbaneToday,
  daysUntilExpiry,
  reminderDecision,
  supersededDocumentIds,
  type ReminderMilestone,
} from "@/lib/documents";
import { buildChecklist, slotLabel, slotsToChase } from "@/lib/compliance";
import {
  emailEnabled,
  sendDocumentExpiryManager,
  sendDocumentExpiryTrainer,
  sendMissingDocumentsTrainer,
} from "@/lib/email";
import { getStaffTrainerIds } from "@/lib/staff";
import { isAuthorisedCronRequest } from "@/lib/cron";
import type { DocumentType, TrainerDocument } from "@/lib/types";

type ReminderDocument = TrainerDocument & {
  trainer: { name: string; email: string | null } | null;
  document_type: { label: string } | null;
};

export async function GET(request: Request) {
  if (!isAuthorisedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const managerEmail = process.env.PT_MANAGER_EMAIL;
  if (!emailEnabled || !managerEmail) {
    return NextResponse.json({ skipped: true, reason: "Email not configured" });
  }

  const supabase = createAdminClient();

  // Only non-rejected documents that carry an expiry date can trigger reminders.
  const { data: documents, error } = await supabase
    .from("trainer_documents")
    .select("*, trainer:trainers(name, email), document_type:document_types(label)")
    .not("expiry_date", "is", null)
    .neq("status", "rejected")
    .returns<ReminderDocument[]>();

  if (error || !documents) {
    return NextResponse.json({ error: "Could not load documents" }, { status: 500 });
  }

  const { data: reminders } = await supabase
    .from("document_reminders")
    .select("document_id, milestone, sent_on");

  // One "today" for the whole run, and it is Brisbane's: the same date the
  // expiry maths uses, and the date stamped on the reminder log, which is what
  // stops the expired alert going out twice in a day. The cron runs at 8am
  // Brisbane, when the UTC date is still yesterday.
  const now = new Date();
  const todayStr = brisbaneToday(now);

  // What has already been reminded: pre-expiry milestones ever, expired today.
  const sentMilestones = new Map<string, Set<string>>();
  const expiredSentToday = new Set<string>();
  for (const r of reminders ?? []) {
    if (r.milestone === "expired") {
      if (r.sent_on === todayStr) expiredSentToday.add(r.document_id);
    } else {
      const set = sentMilestones.get(r.document_id) ?? new Set<string>();
      set.add(r.milestone);
      sentMilestones.set(r.document_id, set);
    }
  }

  // Supersession is per trainer: a renewed document silences the old one.
  const byTrainer = new Map<string, ReminderDocument[]>();
  for (const doc of documents) {
    const list = byTrainer.get(doc.trainer_id) ?? [];
    list.push(doc);
    byTrainer.set(doc.trainer_id, list);
  }
  const superseded = new Set<string>();
  for (const docs of byTrainer.values()) {
    for (const id of supersededDocumentIds(docs)) superseded.add(id);
  }

  let sent = 0;
  const rowsToLog: { document_id: string; milestone: ReminderMilestone; sent_on: string }[] = [];

  for (const doc of documents) {
    if (superseded.has(doc.id) || !doc.expiry_date) continue;

    const days = daysUntilExpiry(doc.expiry_date, now);
    const decision = reminderDecision(
      days,
      sentMilestones.get(doc.id) ?? new Set<string>(),
      expiredSentToday.has(doc.id),
    );
    if (!decision.send) continue;

    const typeLabel = doc.document_type?.label ?? "Document";
    const label = doc.custom_label ? `${typeLabel}: ${doc.custom_label}` : typeLabel;

    const params = {
      trainerId: doc.trainer_id,
      trainerName: doc.trainer?.name ?? "A trainer",
      documentTypeId: doc.document_type_id,
      documentLabel: label,
      expiryDate: doc.expiry_date,
      expired: decision.send === "expired",
      daysRemaining: Math.max(days, 0),
    };
    const trainerEmail = doc.trainer?.email;
    if (trainerEmail) await sendDocumentExpiryTrainer(trainerEmail, params);
    if (trainerEmail?.toLowerCase() !== managerEmail.toLowerCase()) {
      await sendDocumentExpiryManager(managerEmail, { ...params, trainerEmailed: !!trainerEmail });
    }
    sent += 1;

    for (const milestone of decision.record) {
      rowsToLog.push({ document_id: doc.id, milestone, sent_on: todayStr });
    }
  }

  // Log what went out so tomorrow's run doesn't repeat it. The read-based
  // decision above already skips anything sent, so on a same-day re-run this
  // list is empty; the unique indexes are a final backstop against races.
  if (rowsToLog.length > 0) {
    const { error: logError } = await supabase.from("document_reminders").insert(rowsToLog);
    if (logError) console.error("Could not log document reminders", logError);
  }

  const missing = await remindMissing(supabase, now, todayStr);

  return NextResponse.json({ sent, checked: documents.length, missing });
}

// Brisbane's day of the week for the run, Monday = "Mon".
const BRISBANE_WEEKDAY = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Brisbane", weekday: "short" });

async function remindMissing(
  supabase: ReturnType<typeof createAdminClient>,
  now: Date,
  todayStr: string,
): Promise<number | string> {
  if (BRISBANE_WEEKDAY.format(now) !== "Mon") return "not Monday";

  const { data: settings } = await supabase
    .from("compliance_settings")
    .select("missing_reminders_enabled")
    .maybeSingle<{ missing_reminders_enabled: boolean }>();
  if (!settings?.missing_reminders_enabled) return "switched off";

  const [{ data: trainers }, { data: types }, { data: docs }, { data: logins }, { data: sentToday }, staffIds] =
    await Promise.all([
      supabase.from("trainers").select("id, name, email").eq("active", true).returns<{ id: string; name: string; email: string | null }[]>(),
      supabase.from("document_types").select("*").returns<DocumentType[]>(),
      supabase.from("trainer_documents").select("*").returns<TrainerDocument[]>(),
      // Only people who can sign in and upload: a link they can't open just
      // turns into an email to the PT Manager, which is what this prevents.
      supabase.from("profiles").select("trainer_id").not("trainer_id", "is", null).returns<{ trainer_id: string }[]>(),
      supabase.from("compliance_missing_reminders").select("trainer_id").eq("sent_on", todayStr).returns<{ trainer_id: string }[]>(),
      getStaffTrainerIds(supabase),
    ]);

  const canSignIn = new Set((logins ?? []).map((l) => l.trainer_id));
  const already = new Set((sentToday ?? []).map((r) => r.trainer_id));
  let count = 0;
  for (const trainer of trainers ?? []) {
    if (!trainer.email || !canSignIn.has(trainer.id) || already.has(trainer.id)) continue;
    const slots = buildChecklist(
      types ?? [],
      (docs ?? []).filter((d) => d.trainer_id === trainer.id),
      { isStaff: staffIds.has(trainer.id), active: true },
      now,
    );
    const chase = slotsToChase(slots);
    if (chase.length === 0) continue;
    try {
      await sendMissingDocumentsTrainer(trainer.email, {
        trainerName: trainer.name,
        items: chase.map((s) => ({ label: slotLabel(s), rejected: s.state === "rejected", typeId: s.type.id })),
      });
    } catch (e) {
      console.error("Missing documents email failed", e);
      continue;
    }
    const { error } = await supabase.from("compliance_missing_reminders").insert({ trainer_id: trainer.id, sent_on: todayStr });
    if (error) console.error("Could not log missing documents reminder", error);
    count += 1;
  }
  return count;
}
