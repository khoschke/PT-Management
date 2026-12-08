"use client";

import { useTransition } from "react";
import { setMissingReminders } from "../types/actions";

// Weekly "documents still needed" emails (0028). Off until the PT Manager has
// loaded what's already on file, so nobody is chased for a contract the gym
// already holds.
export default function MissingRemindersToggle({ enabled }: { enabled: boolean }) {
  const [isPending, startTransition] = useTransition();
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-fill/60 px-4 py-3">
      <p className="max-w-2xl text-sm text-secondary-label">
        <span className="font-semibold text-foreground">Weekly reminders for missing documents: {enabled ? "on" : "off"}.</span>{" "}
        {enabled
          ? "Each Monday, anyone missing a required document (or whose upload wasn't accepted) is emailed a link to upload it themselves."
          : "Switch this on once you've loaded the documents you already hold, so nobody is chased for something the gym has."}{" "}
        Expiry reminders always go out.
      </p>
      <button
        type="button"
        disabled={isPending}
        onClick={() => startTransition(async () => void (await setMissingReminders(!enabled)))}
        className={`press rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50 ${
          enabled ? "bg-fill text-foreground ring-1 ring-inset ring-black/10" : "bg-foreground text-white"
        }`}
      >
        {isPending ? "Saving..." : enabled ? "Turn off" : "Turn on"}
      </button>
    </div>
  );
}
