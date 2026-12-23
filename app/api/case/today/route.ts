import { NextRequest, NextResponse } from "next/server";
import { getWeekClueDates, loadPlayableCase } from "@/lib/cases";
import { toPublicCase } from "@/lib/case-schema";
import { getCaseNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

// GET /api/case/today?date=YYYY-MM-DD — the case for the player's local date,
// without the culprit, motive, solution or any lead results.
export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");
  const c = await loadPlayableCase(date);
  if (!c || !date) {
    return NextResponse.json({ error: "No case is on file for today." }, { status: 404 });
  }
  return NextResponse.json(toPublicCase(c, date, getCaseNumber(date), await getWeekClueDates(date)));
}
