import { NextRequest, NextResponse } from "next/server";
import { loadPlayableCase } from "@/lib/cases";

// POST /api/case/lead { date, leadId } — reveals one lead's result.
// The culprit itself is only revealed by /api/case/accuse.
// shortcut: the four-lead limit is client-side, so a script can read every lead; add a signed per-player play token if cheating shows up.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const c = await loadPlayableCase(body?.date);
  if (!c) return NextResponse.json({ error: "Case not found" }, { status: 404 });

  const lead = c.leads.find((l) => l.id === body?.leadId);
  if (!lead) return NextResponse.json({ error: "Unknown lead" }, { status: 400 });

  return NextResponse.json({ leadId: lead.id, result: lead.result });
}
