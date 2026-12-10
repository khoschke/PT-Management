// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CrashCatcher } from "@/test/CrashCatcher";
import type { DocumentType } from "@/lib/types";
import { prepareDocumentUpload, recordUploadedDocument } from "../actions";
import UploadForm from "./UploadForm";

// Nothing here reaches Supabase or the network: the server actions and the
// browser storage client are both mocked.
vi.mock("../actions", () => ({ prepareDocumentUpload: vi.fn(), recordUploadedDocument: vi.fn() }));
const upload = vi.fn();
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ storage: { from: () => ({ upload }) } }),
}));
const prepare = vi.mocked(prepareDocumentUpload);
const record = vi.mocked(recordUploadedDocument);

const types: DocumentType[] = [
  { id: "type-cert", key: "cert_iv", label: "Cert IV", expiry_rule: "none", active: true, sort_order: 1 } as DocumentType,
];

function fileOf(bytes: number, name = "scan.pdf", type = "application/pdf") {
  const f = new File(["x"], name, { type });
  Object.defineProperty(f, "size", { value: bytes });
  return f;
}

async function chooseAndSubmit(file: File) {
  render(
    <CrashCatcher>
      <UploadForm trainerId="trainer-1" documentTypes={types} />
    </CrashCatcher>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Upload a document" }));
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Upload document" }));
  });
}

beforeEach(() => {
  prepare.mockReset();
  record.mockReset();
  upload.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("UploadForm", () => {
  // The bug (8 Dec 2026): the file went through a server action, which refuses
  // a body over 1 MB, so any bigger scan crashed the page.
  it("sends a 3 MB file straight to storage, and only its details to the server", async () => {
    prepare.mockResolvedValue({ ok: true, objectPath: "trainer-1/abc_scan.pdf" });
    upload.mockResolvedValue({ error: null });
    record.mockResolvedValue({ status: "success" });

    const file = fileOf(3 * 1024 * 1024);
    await chooseAndSubmit(file);

    expect(prepare).toHaveBeenCalledWith(expect.objectContaining({ trainerId: "trainer-1", fileName: "scan.pdf", fileSize: 3 * 1024 * 1024 }));
    expect(upload).toHaveBeenCalledWith("trainer-1/abc_scan.pdf", file, expect.anything());
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ objectPath: "trainer-1/abc_scan.pdf" }));
    for (const call of [...prepare.mock.calls, ...record.mock.calls]) {
      expect(Object.values(call[0]).some((v) => v instanceof File)).toBe(false);
    }
    expect(screen.queryByText("The page crashed")).toBeNull();
  });

  it("stops an over-size file before anything is sent", async () => {
    await chooseAndSubmit(fileOf(11 * 1024 * 1024));
    expect(prepare).not.toHaveBeenCalled();
    expect(upload).not.toHaveBeenCalled();
    expect(screen.getAllByText("That file is over the 10 MB limit.").length).toBeGreaterThan(0);
  });

  it("keeps the form open with a message if storage refuses the file", async () => {
    prepare.mockResolvedValue({ ok: true, objectPath: "trainer-1/abc_scan.pdf" });
    upload.mockResolvedValue({ error: { message: "network" } });
    await chooseAndSubmit(fileOf(2 * 1024 * 1024));
    expect(record).not.toHaveBeenCalled();
    expect(screen.getByText(/didn't upload/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Upload document" })).toBeTruthy();
  });

  it("survives a server action throwing, without taking the page down", async () => {
    prepare.mockRejectedValue(new Error("Body exceeded 1 MB limit"));
    await chooseAndSubmit(fileOf(2 * 1024 * 1024));
    expect(screen.queryByText("The page crashed")).toBeNull();
    expect(screen.getByText(/Something went wrong uploading/)).toBeTruthy();
  });
});

describe("one certificate, two documents", () => {
  const faCpr: DocumentType[] = [
    { id: "type-fa", key: "first_aid", label: "First Aid", expiry_rule: "required", required_for: "everyone", active: true, sort_order: 22 } as DocumentType,
    { id: "type-cpr", key: "cpr", label: "CPR", expiry_rule: "required", required_for: "everyone", active: true, sort_order: 24 } as DocumentType,
  ];

  // Karl, 8 Dec 2026: First Aid and CPR come on one certificate but expire a
  // year and three years out. Filing it as First Aid offers CPR alongside,
  // with its own date, and sends both.
  it("sends CPR with its own expiry when the file is filed as First Aid", async () => {
    prepare.mockResolvedValue({ ok: true, objectPath: "trainer-1/abc_cert.pdf" });
    upload.mockResolvedValue({ error: null });
    record.mockResolvedValue({ status: "success" });

    render(
      <CrashCatcher>
        <UploadForm trainerId="trainer-1" documentTypes={faCpr} presetTypeId="type-fa" startOpen />
      </CrashCatcher>,
    );
    fireEvent.change(document.querySelector('input[name="expiryDate"]') as HTMLInputElement, { target: { value: "2029-12-08" } });
    fireEvent.change(screen.getByLabelText("CPR expiry date"), { target: { value: "2027-12-08" } });
    fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [fileOf(500_000)] } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Upload document" }));
    });

    expect(prepare).toHaveBeenCalledWith(
      expect.objectContaining({
        documentTypeId: "type-fa",
        expiryDate: "2029-12-08",
        alsoCovers: [{ documentTypeId: "type-cpr", expiryDate: "2027-12-08" }],
      }),
    );
  });
});
