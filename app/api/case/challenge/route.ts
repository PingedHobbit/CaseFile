import { NextRequest, NextResponse } from "next/server";
import { loadPlayableCase } from "@/lib/cases";

// POST /api/case/challenge { date, suspectId, line, leadId } — does this lead
// disprove this sentence of the suspect's statement?
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const c = await loadPlayableCase(body?.date);
  if (!c) return NextResponse.json({ error: "Case not found" }, { status: 404 });

  return NextResponse.json({
    caught: c.contradictions.some(
      (x) => x.suspectId === body.suspectId && x.line === body.line && x.leadId === body.leadId
    ),
  });
}
