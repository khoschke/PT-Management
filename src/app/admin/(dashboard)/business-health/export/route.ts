import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { brisbaneDay, leadActivityByWeek, monthsToCsv, weeksToCsv } from "@/lib/businessHealth";
import { loadBusinessHealth } from "../data";

export const dynamic = "force-dynamic";

// A PT's own Business Health log as CSV (item 26, point 5: export, then
// delete, when they leave). Reads through the PT's own session, so RLS hands
// back only their rows; anyone else gets nothing to export.

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.profile || user.profile.role !== "trainer" || !user.profile.trainer_id) {
    return new NextResponse("Not found", { status: 404 });
  }

  const kind = request.nextUrl.searchParams.get("kind") === "monthly" ? "monthly" : "weekly";
  const data = await loadBusinessHealth(user, user.profile.trainer_id);
  const csv =
    kind === "monthly"
      ? monthsToCsv(data.months)
      : weeksToCsv(data.weeks, leadActivityByWeek(data.leads, user.profile.trainer_id));

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="business-health-${kind}-${brisbaneDay(new Date())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
