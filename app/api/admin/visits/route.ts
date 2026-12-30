import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import { addDays } from "@/lib/utils";
import type { VisitCounts, VisitEvent, VisitReport } from "@/lib/visits";

export const dynamic = "force-dynamic";

// GET /api/admin/visits?days=7: totals by source and by day.
export async function GET(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const days = req.nextUrl.searchParams.get("days") === "28" ? 28 : 7;
  const since = addDays(new Date().toISOString().slice(0, 10), 1 - days);
  const rows = await prisma.visitCount.findMany({ where: { date: { gte: since } } });

  const totals = (by: "source" | "date") => {
    const groups = new Map<string, VisitCounts>();
    for (const r of rows) {
      const g = groups.get(r[by]) ?? { new: 0, returning: 0, started: 0, finished: 0 };
      g[r.event as VisitEvent] += r.count;
      groups.set(r[by], g);
    }
    return Array.from(groups, ([key, counts]) => ({ key, ...counts }));
  };
  const report: VisitReport = {
    bySource: totals("source").sort((a, b) => b.new + b.returning - a.new - a.returning),
    byDay: totals("date").sort((a, b) => b.key.localeCompare(a.key)),
  };
  return NextResponse.json(report);
}
