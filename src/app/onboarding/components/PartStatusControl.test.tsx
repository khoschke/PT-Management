// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CrashCatcher } from "@/test/CrashCatcher";
import { setPartStatus } from "../actions";
import { PartStatusControl } from "./PartStatusControl";

// The server action is mocked, so nothing here reaches Supabase or the network.
vi.mock("../actions", () => ({ setPartStatus: vi.fn() }));
const setStatus = vi.mocked(setPartStatus);

// The active option is the one painted in the accent colour.
function activeOption() {
  return screen
    .getAllByRole("button")
    .find((b) => b.style.background === "var(--ob-accent)")?.textContent;
}

async function choose(label: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: label }));
  });
}

function renderControl() {
  render(
    <CrashCatcher>
      <PartStatusControl partNumber={2} initialStatus="in_progress" />
    </CrashCatcher>,
  );
}

beforeEach(() => {
  setStatus.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("PartStatusControl", () => {
  it("keeps the new status once the server saves it", async () => {
    setStatus.mockResolvedValue({ ok: true });
    renderControl();

    await choose("Complete");

    expect(setStatus).toHaveBeenCalledWith(2, "complete");
    expect(activeOption()).toBe("Complete");
  });

  // PR #60 fault 3: setPartStatus was awaited with no try/catch and no
  // fallback, so a dropped request took the page down.
  it("does not crash and puts back the saved status when the request fails outright", async () => {
    setStatus.mockRejectedValue(new TypeError("Failed to fetch"));
    renderControl();

    await choose("Complete");

    expect(screen.queryByText("The page crashed")).toBeNull();
    expect(activeOption()).toBe("In progress");
  });

  it("puts back the saved status when the server refuses the change", async () => {
    setStatus.mockResolvedValue({ ok: false, message: "Not signed in" });
    renderControl();

    await choose("Complete");

    expect(activeOption()).toBe("In progress");
  });
});
