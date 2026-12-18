import { NextRequest, NextResponse } from "next/server";
import { loadPlayableCase } from "@/lib/cases";

// POST /api/case/accuse { date, suspectId } — checks the accusation and
// returns the full solution.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const c = await loadPlayableCase(body?.date);
  if (!c) return NextResponse.json({ error: "Case not found" }, { status: 404 });

  if (!c.suspects.some((s) => s.id === body?.suspectId)) {
    return NextResponse.json({ error: "Unknown suspect" }, { status: 400 });
  }

  return NextResponse.json({
    correct: body.suspectId === c.culpritId,
    culpritId: c.culpritId,
    motive: c.motive,
    solution: c.solution,
    keyLeadIds: c.keyLeadIds,
  });
}
