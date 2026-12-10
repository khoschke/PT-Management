import { describe, expect, it } from "vitest";
import { actorFor } from "./actor";

describe("who actioned it", () => {
  it("names an owner, so the trainer doesn't read it as the PT Manager", () => {
    expect(actorFor({ role: "owner", full_name: "Daniel Catanzaro" })).toMatchObject({
      isOwner: true,
      signature: "Daniel Catanzaro (Owner)",
    });
  });
  it("is the PT Manager for the manager role, whatever their name", () => {
    expect(actorFor({ role: "manager", full_name: "Karl" })).toMatchObject({ isOwner: false, signature: "the PT Manager", title: "The PT Manager" });
  });
  it("still reads sensibly for an owner with no name on file", () => {
    expect(actorFor({ role: "owner", full_name: null }).title).toBe("One of the owners");
  });
});
