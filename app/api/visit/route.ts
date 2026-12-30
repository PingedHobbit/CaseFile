import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { addDays, isDateString, isPlayableDate } from "@/lib/utils";
import { isSource, VISIT_EVENTS } from "@/lib/visits";

const MAX_SOURCES_PER_DAY = 100;

// POST /api/visit { date, source, event } adds one to that day's total. Stores nothing about the visitor.
// shortcut: no rate limit, so a script could inflate the totals; add one if the numbers look wrong.
export async function POST(req: NextRequest) {
  const { date, source, event } = (await req.json().catch(() => null)) ?? {};
  const yesterday = addDays(new Date().toISOString().slice(0, 10), -1);
  if (!isDateString(date) || !isPlayableDate(date) || date < yesterday || !isSource(source) || !VISIT_EVENTS.includes(event)) {
    return NextResponse.json({ error: "Invalid visit" }, { status: 400 });
  }
  if (await getAdminSession()) return new NextResponse(null, { status: 204 }); // your own visits don't count

  // Made-up sources can't fill the table.
  const sources = await prisma.visitCount.findMany({ where: { date }, distinct: ["source"], select: { source: true } });
  const known = sources.length < MAX_SOURCES_PER_DAY || sources.some((s) => s.source === source);
  const key = { date, source: known ? source : "other", event };
  await prisma.visitCount.upsert({
    where: { date_source_event: key },
    create: { ...key, count: 1 },
    update: { count: { increment: 1 } },
  });
  return new NextResponse(null, { status: 204 });
}
