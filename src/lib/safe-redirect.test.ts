import { describe, expect, it } from "vitest";

import { safeRedirectPath } from "./safe-redirect";

// The sign-in page sends people wherever ?redirectTo= says once they are in.
// Anything that could resolve to another site must fall back to the lead
// board, or the real sign-in page becomes a launch pad for phishing.

describe("safeRedirectPath", () => {
  it("keeps paths on this site", () => {
    expect(safeRedirectPath("/admin/documents")).toBe("/admin/documents");
    expect(safeRedirectPath("/onboarding/3")).toBe("/onboarding/3");
    expect(safeRedirectPath("/admin?status=New")).toBe("/admin?status=New");
  });

  it("falls back when there is nothing to go to", () => {
    expect(safeRedirectPath(null)).toBe("/admin");
    expect(safeRedirectPath(undefined)).toBe("/admin");
    expect(safeRedirectPath("")).toBe("/admin");
  });

  it.each([
    "https://evil.example",
    "http://evil.example/admin",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "javascript:alert(1)",
    "evil.example",
  ])("refuses %j", (value) => {
    expect(safeRedirectPath(value)).toBe("/admin");
  });
});
