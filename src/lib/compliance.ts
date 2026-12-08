// The compliance checklist (0028_compliance_checklist.sql; Karl, 8 Dec 2026).
//
// Until December 2026 the portal only knew what had been uploaded, so a trainer
// with one first-aid certificate and no insurance read "All current". Here each
// document type says who must have one, and a trainer's documents are laid out
// as one slot per required type (plus a slot for anything else they've filed).
// A missing required document is "Action needed", the same as an expired one.
//
// Pure functions only, so the compliance pages, the trainer's own page and the
// reminder cron all read the same rules, and the tests need no database.

import { getExpiryBand, supersededDocumentIds, supersessionKey } from "./documents";
import type { DocumentType, TrainerDocument } from "./types";

export type SlotState = "ok" | "soon" | "pending" | "expired" | "rejected" | "missing";

/** Best first. A slot takes the state of its best document. */
const STATE_RANK: SlotState[] = ["ok", "soon", "pending", "expired", "rejected", "missing"];

export interface Person {
  /** On the staff development pathway rather than a PT. */
  isStaff: boolean;
  /** Inactive trainers are shown but nothing is required of them. */
  active: boolean;
}

export function isRequired(type: Pick<DocumentType, "required_for" | "active">, who: Person): boolean {
  if (!who.active || !type.active) return false;
  return type.required_for === "everyone" || (type.required_for === "pts" && !who.isStaff);
}

export interface Slot {
  key: string;
  type: DocumentType;
  /** Set for an "Other" document, e.g. Blue Card. */
  customLabel: string | null;
  required: boolean;
  state: SlotState;
  /** Something in this slot is waiting for the PT Manager. */
  needsReview: boolean;
  /** In force or waiting for review, plus a rejected upload newer than any of those. Best first. */
  current: TrainerDocument[];
  /** Replaced by a later verified one, or rejected before the current one came in. Newest first. */
  previous: TrainerDocument[];
}

function docState(doc: TrainerDocument, now: Date): SlotState {
  if (doc.status === "rejected") return "rejected";
  const band = getExpiryBand(doc.expiry_date, now);
  if (band === "expired") return "expired";
  if (doc.status === "pending") return "pending";
  return band === "soon" ? "soon" : "ok";
}

const rank = (s: SlotState) => STATE_RANK.indexOf(s);
const newestFirst = (a: TrainerDocument, b: TrainerDocument) => b.uploaded_at.localeCompare(a.uploaded_at);

/**
 * One trainer's documents as a checklist: a slot for every type required of
 * them (empty if nothing is filed), and a slot for anything else they have.
 * Ordered as the types are (sort_order), required first within that.
 */
export function buildChecklist(
  types: DocumentType[],
  docs: TrainerDocument[],
  who: Person,
  now: Date = new Date(),
): Slot[] {
  const superseded = supersededDocumentIds(docs);
  const groups = new Map<string, TrainerDocument[]>();
  for (const doc of docs) {
    const key = supersessionKey(doc);
    groups.set(key, [...(groups.get(key) ?? []), doc]);
  }

  const slots: Slot[] = [];
  const sorted = [...types].sort((a, b) => a.sort_order - b.sort_order || a.label.localeCompare(b.label));
  for (const type of sorted) {
    const required = isRequired(type, who);
    const keys = [...groups.keys()].filter((k) => k.startsWith(`${type.id}::`));
    const bare = supersessionKey({ document_type_id: type.id, custom_label: null });
    if (required && !keys.includes(bare)) keys.unshift(bare);

    for (const key of keys) {
      const group = [...(groups.get(key) ?? [])].sort(newestFirst);
      const live = group.filter((d) => d.status !== "rejected" && !superseded.has(d.id));
      const newestLive = live[0]?.uploaded_at ?? "";
      const freshRejects = group.filter((d) => d.status === "rejected" && d.uploaded_at > newestLive);
      const current = [...live, ...freshRejects].sort(
        (a, b) => rank(docState(a, now)) - rank(docState(b, now)) || newestFirst(a, b),
      );
      const shown = new Set(current.map((d) => d.id));
      const previous = group.filter((d) => !shown.has(d.id));
      const state = current.length === 0 ? "missing" : docState(current[0], now);
      slots.push({
        key,
        type,
        customLabel: group[0]?.custom_label ?? null,
        required: required && key === bare,
        state,
        needsReview: current.some((d) => d.status === "pending"),
        current,
        previous,
      });
    }
  }
  return slots;
}

export type Headline = "action" | "review" | "soon" | "ok" | "none";

export interface ComplianceSummary {
  headline: Headline;
  /** Labels of required types with nothing current on file. */
  missing: string[];
  expired: number;
  rejected: number;
  soon: number;
  pending: number;
  total: number;
}

export function slotLabel(slot: Pick<Slot, "type" | "customLabel">): string {
  return slot.customLabel ? `${slot.type.label}: ${slot.customLabel}` : slot.type.label;
}

export function summarise(slots: Slot[]): ComplianceSummary {
  const missing = slots.filter((s) => s.required && s.state === "missing").map(slotLabel);
  const count = (state: SlotState) => slots.filter((s) => s.state === state).length;
  const expired = count("expired");
  const rejected = count("rejected");
  const soon = count("soon");
  const pending = slots.filter((s) => s.needsReview).length;
  const total = slots.reduce((n, s) => n + s.current.length + s.previous.length, 0);
  const headline: Headline =
    missing.length > 0 || expired > 0 || rejected > 0
      ? "action"
      : pending > 0
        ? "review"
        : soon > 0
          ? "soon"
          : total > 0
            ? "ok"
            : "none";
  return { headline, missing, expired, rejected, soon, pending, total };
}

/** Required slots a trainer should be nudged to fill: nothing on file, or their upload was rejected. */
export function slotsToChase(slots: Slot[]): Slot[] {
  return slots.filter((s) => s.required && (s.state === "missing" || s.state === "rejected"));
}

/** Where a trainer uploads a given type: their own page, with that type's form open. */
export function uploadPathFor(typeId: string): string {
  return `/admin/documents?upload=${encodeURIComponent(typeId)}`;
}

/**
 * A first guess at the type from the file name, for the bulk upload. Most
 * scans arrive named for what they are ("First Aid & CPR 2026.pdf",
 * "Guild_CertificateOfCurrency.pdf"). Only a starting point: every row can be
 * changed before anything uploads.
 */
export function guessDocumentTypes(
  fileName: string,
  types: Pick<DocumentType, "id" | "key">[],
): { primary: string | null; alsoCovers: string | null } {
  const n = fileName.toLowerCase().replace(/[_\-.]+/g, " ");
  const id = (key: string) => types.find((t) => t.key === key)?.id ?? null;
  const firstAid = /first\s*aid/.test(n);
  const cpr = /\bcpr\b/.test(n);
  if (firstAid && cpr) return { primary: id("first_aid"), alsoCovers: id("cpr") };
  if (firstAid) return { primary: id("first_aid"), alsoCovers: null };
  if (cpr) return { primary: id("cpr"), alsoCovers: null };
  if (/insurance|currency|liability|indemnity/.test(n)) return { primary: id("insurance"), alsoCovers: null };
  if (/contract|agreement/.test(n)) return { primary: id("contract"), alsoCovers: null };
  if (/cert\s*(iii|iv|3|4)\b|certificate\s*(iii|iv)|qualification|diploma|degree/.test(n))
    return { primary: id("qualification"), alsoCovers: null };
  return { primary: null, alsoCovers: null };
}
