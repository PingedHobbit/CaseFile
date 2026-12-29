import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { loadPlayableCase } from "@/lib/cases";
import { ACTIONS_PER_DAY } from "@/lib/case-schema";

// POST /api/case/accuse { date, suspectId, playId, leadsUsed, motive? }
// A wrong accusation returns the full solution. A right one first returns the
// motive options, then the full solution once called again with a motive.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const c = await loadPlayableCase(body?.date);
  if (!c) return NextResponse.json({ error: "Case not found" }, { status: 404 });

  if (!c.suspects.some((s) => s.id === body.suspectId)) {
    return NextResponse.json({ error: "Unknown suspect" }, { status: 400 });
  }

  // shortcut: no rate limit, so a script could skew the crowd results; add one if the numbers look wrong.
  if (typeof body.playId === "string" && /^[0-9a-f]{32}$/.test(body.playId)) {
    const n = body.leadsUsed;
    const leadsUsed = Number.isInteger(n) && n >= 1 && n <= ACTIONS_PER_DAY ? n : null;
    await prisma.result
      .upsert({
        where: { playId: body.playId },
        create: { playId: body.playId, date: body.date, suspectId: body.suspectId, leadsUsed },
        update: {}, // the first accusation stands
      })
      .catch((e) => console.error("Could not record result", e)); // never block the verdict
  }

  const correct = body.suspectId === c.culpritId;
  const asksMotive = correct && c.decoyMotives.length > 0;
  if (asksMotive) {
    const motives = [c.motive, ...c.decoyMotives].sort(); // alphabetical, so position gives nothing away
    if (body.motive === undefined) return NextResponse.json({ correct, motives });
    if (!motives.includes(body.motive)) return NextResponse.json({ error: "Unknown motive" }, { status: 400 });
  }

  return NextResponse.json({
    correct,
    culpritId: c.culpritId,
    motive: c.motive,
    motiveCorrect: asksMotive ? body.motive === c.motive : null,
    solution: c.solution,
    keyLeadIds: c.keyLeadIds,
    contradictions: c.contradictions,
    weeklyClue: c.weeklyClue,
  });
}
