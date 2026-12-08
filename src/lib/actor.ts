// Who did something, for the emails it sends (Karl, 8 Dec 2026). Owners have
// the PT Manager's access, but when an owner approves or rejects something the
// trainer should hear it was them, not "the PT Manager", and the PT Manager
// should hear about it too.

import type { Profile } from "./types";

export interface Actor {
  isOwner: boolean;
  /** "Daniel Catanzaro" for an owner; "the PT Manager" otherwise. */
  name: string;
  /** How emails sign it: "Daniel Catanzaro (Owner)" or "the PT Manager". */
  signature: string;
  /** Capitalised, for the start of a line or a label: "Daniel Catanzaro (Owner)" or "The PT Manager". */
  title: string;
}

export function actorFor(profile: Pick<Profile, "role" | "full_name"> | null | undefined): Actor {
  if (profile?.role === "owner") {
    const name = profile.full_name?.trim();
    if (!name) return { isOwner: true, name: "one of the owners", signature: "one of the owners", title: "One of the owners" };
    return { isOwner: true, name, signature: `${name} (Owner)`, title: `${name} (Owner)` };
  }
  return { isOwner: false, name: "the PT Manager", signature: "the PT Manager", title: "The PT Manager" };
}
