import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCaseNumber, isDateString, isPlayableDate } from "@/lib/utils";

// GET /api/case/archive?before=YYYY-MM-DD — published cases before the player's local date.
export async function GET(req: NextRequest) {
  const before = req.nextUrl.searchParams.get("before");
  if (!isDateString(before) || !isPlayableDate(before)) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }
  const rows = await prisma.case.findMany({
    where: { isPublished: true, scheduledDate: { lt: before } },
    orderBy: { scheduledDate: "desc" },
    select: { scheduledDate: true, title: true, theme: true },
  });
  return NextResponse.json(
    rows.map((r) => ({ date: r.scheduledDate, number: getCaseNumber(r.scheduledDate), title: r.title, theme: r.theme }))
  );
}
