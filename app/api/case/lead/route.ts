import { NextRequest, NextResponse } from "next/server";
import { loadPlayableCase } from "@/lib/cases";

// POST /api/case/lead { date, leadId } — reveals one lead's result.
// The four-action limit is enforced by the client, like ChronoCast's guesses;
// the culprit itself is only revealed by /api/case/accuse.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const c = await loadPlayableCase(body?.date);
  if (!c) return NextResponse.json({ error: "Case not found" }, { status: 404 });

  const lead = c.leads.find((l) => l.id === body?.leadId);
  if (!lead) return NextResponse.json({ error: "Unknown lead" }, { status: 400 });

  return NextResponse.json({ leadId: lead.id, result: lead.result });
}
