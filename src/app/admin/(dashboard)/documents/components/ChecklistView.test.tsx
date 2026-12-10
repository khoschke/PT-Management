// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CrashCatcher } from "@/test/CrashCatcher";
import type { DocumentType } from "@/lib/types";
import type { SlotView } from "../checklist";
import ChecklistView from "./ChecklistView";

vi.mock("../actions", () => ({
  prepareDocumentUpload: vi.fn(),
  recordUploadedDocument: vi.fn(),
  addDocumentCoverage: vi.fn(),
  deleteDocument: vi.fn(),
  getDocumentDownloadUrl: vi.fn(),
  rejectDocument: vi.fn(),
  updateDocumentDetails: vi.fn(),
  verifyDocument: vi.fn(),
}));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ storage: { from: () => ({ upload: vi.fn() }) } }) }));

afterEach(cleanup);

const types: DocumentType[] = [
  { id: "t-ins", key: "insurance", label: "Insurance", expiry_rule: "required", required_for: "everyone", active: true, sort_order: 30 } as DocumentType,
  { id: "t-cpr", key: "cpr", label: "CPR", expiry_rule: "required", required_for: "everyone", active: true, sort_order: 24 } as DocumentType,
];

const slot = (typeId: string, label: string, over: Partial<SlotView> = {}): SlotView => ({
  key: `${typeId}::`,
  typeId,
  label,
  required: true,
  state: "missing",
  needsReview: false,
  current: [],
  previous: [],
  ...over,
});

function renderList(openTypeId?: string) {
  render(
    <CrashCatcher>
      <ChecklistView
        slots={[slot("t-cpr", "CPR"), slot("t-ins", "Insurance")]}
        trainerId="tr"
        isManager={false}
        documentTypes={types}
        openTypeId={openTypeId}
      />
    </CrashCatcher>,
  );
}

describe("the document checklist", () => {
  // The bug (8 Dec 2026): a document nobody had uploaded didn't appear at all.
  it("shows a required document that isn't on file, marked missing, with its own upload button", () => {
    renderList();
    const card = document.getElementById("slot-t-ins") as HTMLElement;
    expect(within(card).getByText("Insurance")).toBeTruthy();
    expect(within(card).getByText("Missing")).toBeTruthy();
    expect(within(card).getByRole("button", { name: "Upload" })).toBeTruthy();
    expect(screen.queryByText("The page crashed")).toBeNull();
  });

  // Reminder emails link to /admin/documents?upload=<type id>.
  it("opens the right card's upload form when arriving from an email link", () => {
    renderList("t-ins");
    expect(screen.getByRole("heading", { name: "Upload Insurance" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Upload CPR" })).toBeNull();
  });
});
