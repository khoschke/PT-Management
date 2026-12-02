// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CrashCatcher } from "@/test/CrashCatcher";
import { saveResponse } from "../actions";
import { ActivityField } from "./ActivityField";

// The server action is mocked, so nothing here reaches Supabase or the network.
vi.mock("../actions", () => ({ saveResponse: vi.fn() }));
const save = vi.mocked(saveResponse);

function renderField() {
  render(
    <CrashCatcher>
      <ActivityField partNumber={3} activityKey="why" prompt="Why are you here?" initialValue="" />
    </CrashCatcher>,
  );
  return screen.getByLabelText("Why are you here?");
}

// Type into the box and leave it, which is what fires autosave.
async function typeAndLeave(box: HTMLElement, text: string) {
  await act(async () => {
    fireEvent.change(box, { target: { value: text } });
    fireEvent.blur(box);
  });
}

// What the browser fires when the trainer switches back to the tab.
async function comeBackToTab() {
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

beforeEach(() => {
  save.mockReset();
  // React logs the error a boundary catches. Keep the output readable; the
  // assertions below are what decide whether a test passes.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ActivityField autosave", () => {
  it("saves the answer when the trainer leaves the box", async () => {
    save.mockResolvedValue({ ok: true });
    const box = renderField();

    await typeAndLeave(box, "To get stronger");

    expect(save).toHaveBeenCalledWith(3, "why", "To get stronger");
    expect(await screen.findByText("Saved")).toBeTruthy();
  });

  // PR #60 fault 1: saveResponse was awaited with no try/catch, so a request
  // that failed outright (a phone suspending the tab) took the page down.
  it("does not crash the page when the save request fails outright", async () => {
    save.mockRejectedValue(new TypeError("Failed to fetch"));
    const box = renderField();

    await typeAndLeave(box, "To get stronger");

    expect(screen.queryByText("The page crashed")).toBeNull();
    expect(await screen.findByText("Not saved yet, will retry")).toBeTruthy();
    expect((screen.getByLabelText("Why are you here?") as HTMLInputElement).value).toBe(
      "To get stronger",
    );
  });

  // PR #60 fault 2: the dirty flag was cleared before the save, so a failed
  // save forgot the answer was unsaved and it was never sent again.
  it("keeps a failed answer marked unsaved and retries it when the tab comes back", async () => {
    save.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    save.mockResolvedValueOnce({ ok: true });
    const box = renderField();

    await typeAndLeave(box, "To get stronger");
    expect(await screen.findByText("Not saved yet, will retry")).toBeTruthy();

    await comeBackToTab();

    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith(3, "why", "To get stronger");
    expect(await screen.findByText("Saved")).toBeTruthy();
  });

  it("retries an answer the server refused, not only one that failed to send", async () => {
    save.mockResolvedValueOnce({ ok: false, message: "Not signed in" });
    save.mockResolvedValueOnce({ ok: true });
    const box = renderField();

    await typeAndLeave(box, "To get stronger");
    expect(await screen.findByText("Not saved yet, will retry")).toBeTruthy();

    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });

    expect(save).toHaveBeenCalledTimes(2);
    expect(await screen.findByText("Saved")).toBeTruthy();
  });

  it("sends what is in the box at the retry, not what was there when the save failed", async () => {
    save.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    save.mockResolvedValueOnce({ ok: true });
    const box = renderField();

    await typeAndLeave(box, "To get");
    await act(async () => {
      fireEvent.change(box, { target: { value: "To get stronger for my kids" } });
    });
    await comeBackToTab();

    expect(save).toHaveBeenLastCalledWith(3, "why", "To get stronger for my kids");
  });
});
