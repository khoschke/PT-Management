"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

// Without this, any error on a dashboard page fell through to Next's bare
// "This page couldn't load" screen with no way back (Karl hit it uploading a
// document, 8 Dec 2026). Here the header and nav stay put, "Try again"
// re-fetches from the server, and nothing already saved is lost.
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="rounded-2xl border border-black/5 bg-surface p-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)] sm:p-10">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">Something went wrong on this page</h1>
      <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-secondary-label">
        Usually that&rsquo;s a dropped connection. Anything you&rsquo;d already saved is safe. If it keeps happening,
        let the PT Manager know what you were doing{error.digest ? ` and quote this code: ${error.digest}` : ""}.
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <button
          type="button"
          onClick={() =>
            startTransition(() => {
              router.refresh();
              reset();
            })
          }
          className="press rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-white"
        >
          Try again
        </button>
        <Link href="/admin" className="press rounded-full bg-fill px-5 py-2.5 text-sm font-semibold text-foreground">
          Back to the dashboard
        </Link>
      </div>
    </div>
  );
}
