// Daily catch-up for the Google Drive copies of verified documents (see
// src/lib/drive/sync.ts). Verifying a document copies it straight away; this
// picks up anything verified before the Drive was connected, and retries
// anything that failed. A no-op until GOOGLE_SERVICE_ACCOUNT_KEY is set.

import { NextResponse } from "next/server";
import { isAuthorisedCronRequest } from "@/lib/cron";
import { syncVerifiedDocuments } from "@/lib/drive/sync";

export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isAuthorisedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await syncVerifiedDocuments({ budgetMs: 45_000 }));
  } catch (err) {
    console.error("Drive sync failed", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
