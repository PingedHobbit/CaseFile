import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { aiErrorMessage, draftCase } from "@/lib/ai";
import { prisma } from "@/lib/db";
import { parseCaseData } from "@/lib/case-schema";
import { isDateString, isSunday, weekSunday } from "@/lib/utils";

export const maxDuration = 300;

// POST /api/admin/generate { date, theme, notes } → a draft case for the editor
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  try {
    const data = await draftCase(String(body.theme ?? "").slice(0, 200), String(body.notes ?? "").slice(0, 1000), await weeklyBrief(body.date));
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json({ error: aiErrorMessage(err) }, { status: 502 });
  }
}

/** When the week's Sunday case is already written, asks for a clue that hints at it. */
async function weeklyBrief(date: unknown): Promise<string> {
  if (!isDateString(date) || isSunday(date)) return "";
  const row = await prisma.case.findUnique({ where: { scheduledDate: weekSunday(date) } });
  if (!row) return "";
  const sunday = parseCaseData(row.data);
  const culprit = sunday.suspects.find((s) => s.id === sunday.culpritId);
  return `Sunday's case is "${sunday.title}" (${sunday.setting}). ${sunday.briefing} The culprit is ${culprit?.name}, ${culprit?.role}: ${sunday.solution}
Write a weeklyClue: an odd detail found while closing today's case that quietly helps with Sunday's. It must make sense in today's setting and must not name Sunday's culprit or say what happened. Do not mention Sunday's case anywhere else.`;
}
