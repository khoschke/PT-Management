import { describe, expect, it } from "vitest";
import { buildChecklist, guessDocumentTypes, isRequired, slotsToChase, summarise, uploadPathFor } from "./compliance";
import type { DocumentType, TrainerDocument } from "./types";

// The checklist is what tells the PT Manager whether someone is clear to train.
// The bug it fixes (8 Dec 2026): a trainer with nothing but a first-aid
// certificate read "All current", because only uploaded documents counted.

const NOW = new Date("2026-12-08T00:00:00Z");

function type(key: string, required_for: DocumentType["required_for"], sort_order: number, expiry_rule: DocumentType["expiry_rule"] = "required"): DocumentType {
  return { id: `t-${key}`, key, label: key, expiry_rule, required_for, active: true, sort_order, is_custom: false, created_at: "" };
}

const TYPES = [
  type("contract", "pts", 5, "none"),
  type("qualification", "everyone", 10, "none"),
  type("first_aid", "everyone", 22),
  type("cpr", "everyone", 24),
  type("insurance", "everyone", 30),
  type("other", "nobody", 40, "optional"),
];

let n = 0;
function doc(key: string, over: Partial<TrainerDocument> = {}): TrainerDocument {
  n += 1;
  return {
    id: `d${n}`,
    trainer_id: "tr",
    document_type_id: `t-${key}`,
    custom_label: null,
    file_path: `tr/${n}.pdf`,
    file_name: `${n}.pdf`,
    file_size: 1,
    mime_type: "application/pdf",
    expiry_date: null,
    status: "verified",
    rejection_reason: null,
    verified_by: null,
    verified_at: null,
    uploaded_by: null,
    uploaded_at: `2026-12-0${Math.min(n, 9)}T00:00:00Z`,
    ...over,
  };
}

const PT = { isStaff: false, active: true };
const STAFF = { isStaff: true, active: true };

describe("who must have what", () => {
  it("asks PTs for a contract but not staff, and nothing of an inactive trainer", () => {
    const contract = TYPES[0];
    expect(isRequired(contract, PT)).toBe(true);
    expect(isRequired(contract, STAFF)).toBe(false);
    expect(isRequired(TYPES[4], STAFF)).toBe(true);
    expect(isRequired(TYPES[4], { isStaff: false, active: false })).toBe(false);
    expect(isRequired({ ...TYPES[4], active: false }, PT)).toBe(false);
  });
});

describe("the checklist", () => {
  it("is not All current when required documents are missing (the bug)", () => {
    const slots = buildChecklist(TYPES, [doc("first_aid", { expiry_date: "2029-01-01" })], PT, NOW);
    const summary = summarise(slots);
    expect(summary.headline).toBe("action");
    expect(summary.missing).toEqual(["contract", "qualification", "cpr", "insurance"]);
  });

  it("is All current once every required document is verified and in date", () => {
    const docs = [
      doc("contract"),
      doc("qualification"),
      doc("first_aid", { expiry_date: "2029-01-01" }),
      doc("cpr", { expiry_date: "2027-11-01" }),
      doc("insurance", { expiry_date: "2027-06-01" }),
    ];
    expect(summarise(buildChecklist(TYPES, docs, PT, NOW)).headline).toBe("ok");
  });

  it("shows an optional type only once something is filed against it", () => {
    expect(buildChecklist(TYPES, [], PT, NOW).some((s) => s.type.key === "other")).toBe(false);
    const slots = buildChecklist(TYPES, [doc("other", { custom_label: "Blue Card" }), doc("other", { custom_label: "Sports Trainer" })], PT, NOW);
    expect(slots.filter((s) => s.type.key === "other").map((s) => s.customLabel).sort()).toEqual(["Blue Card", "Sports Trainer"]);
  });

  it("puts a replaced certificate under previous, and the renewal in current", () => {
    const old = doc("cpr", { expiry_date: "2026-11-28" });
    const renewed = doc("cpr", { expiry_date: "2027-11-28" });
    const cpr = buildChecklist(TYPES, [old, renewed], PT, NOW).find((s) => s.type.key === "cpr")!;
    expect(cpr.current.map((d) => d.id)).toEqual([renewed.id]);
    expect(cpr.previous.map((d) => d.id)).toEqual([old.id]);
    expect(cpr.state).toBe("ok");
  });

  it("keeps the old one current while a renewal waits for review, and flags the review", () => {
    const old = doc("insurance", { expiry_date: "2027-06-01" });
    const renewal = doc("insurance", { expiry_date: "2028-01-01", status: "pending" });
    const slot = buildChecklist(TYPES, [old, renewal], PT, NOW).find((s) => s.type.key === "insurance")!;
    expect(slot.current).toHaveLength(2);
    expect(slot.state).toBe("ok");
    expect(slot.needsReview).toBe(true);
  });

  it("calls a slot expired when its only document has lapsed, and rejected when the only upload was rejected", () => {
    const slots = buildChecklist(
      TYPES,
      [doc("cpr", { expiry_date: "2026-11-28" }), doc("insurance", { expiry_date: "2027-06-01", status: "rejected" })],
      PT,
      NOW,
    );
    expect(slots.find((s) => s.type.key === "cpr")!.state).toBe("expired");
    expect(slots.find((s) => s.type.key === "insurance")!.state).toBe("rejected");
    expect(slotsToChase(slots).map((s) => s.type.key)).toEqual(["contract", "qualification", "first_aid", "insurance"]);
  });

  it("keeps two qualifications both current (they don't expire, so neither replaces the other)", () => {
    const slots = buildChecklist(TYPES, [doc("qualification"), doc("qualification")], PT, NOW);
    expect(slots.find((s) => s.type.key === "qualification")!.current).toHaveLength(2);
  });

  it("treats one combined certificate as two slots with their own expiry", () => {
    const shared = { file_path: "tr/fa-cpr.pdf" };
    const slots = buildChecklist(
      TYPES,
      [doc("first_aid", { ...shared, expiry_date: "2029-12-08" }), doc("cpr", { ...shared, expiry_date: "2026-12-20" })],
      PT,
      NOW,
    );
    expect(slots.find((s) => s.type.key === "first_aid")!.state).toBe("ok");
    expect(slots.find((s) => s.type.key === "cpr")!.state).toBe("soon");
  });
});

describe("guessing the type from a file name", () => {
  it("reads the names scans actually arrive with", () => {
    expect(guessDocumentTypes("First Aid & CPR Certificate - Dylan - 2025-11-28.pdf", TYPES)).toEqual({ primary: "t-first_aid", alsoCovers: "t-cpr" });
    expect(guessDocumentTypes("CPR Cert.pdf", TYPES).primary).toBe("t-cpr");
    expect(guessDocumentTypes("Guild_P00403671_CertificateOfCurrencyLiability.pdf", TYPES).primary).toBe("t-insurance");
    expect(guessDocumentTypes("Personal Trainer Contract. Michael.pdf", TYPES).primary).toBe("t-contract");
    expect(guessDocumentTypes("Dylan Heycox Cert IV Fitness.pdf", TYPES).primary).toBe("t-qualification");
    expect(guessDocumentTypes("scan0001.pdf", TYPES).primary).toBeNull();
  });
});

it("links a trainer straight to the upload for that type", () => {
  expect(uploadPathFor("t-cpr")).toBe("/admin/documents?upload=t-cpr");
});
