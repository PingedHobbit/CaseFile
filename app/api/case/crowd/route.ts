import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { loadPlayableCase } from "@/lib/cases";

// GET /api/case/crowd?date=YYYY-MM-DD — how many players accused each suspect.
export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");
  const c = await loadPlayableCase(date);
  if (!c || !date) return NextResponse.json({ error: "Case not found" }, { status: 404 });

  const rows = await prisma.result.groupBy({ by: ["suspectId"], where: { date }, _count: true });
  const counts = new Map(rows.map((r) => [r.suspectId, r._count]));
  return NextResponse.json(Object.fromEntries(c.suspects.map((s) => [s.id, counts.get(s.id) ?? 0])));
}
