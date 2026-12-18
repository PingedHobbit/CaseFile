import { prisma } from "@/lib/db";
import { parseCaseData, type CaseData } from "@/lib/case-schema";
import { isDateString, isPlayableDate } from "@/lib/utils";

/** Loads a published, playable case for the given date, or null. */
export async function loadPlayableCase(date: unknown): Promise<CaseData | null> {
  if (!isDateString(date) || !isPlayableDate(date)) return null;
  const row = await prisma.case.findUnique({ where: { scheduledDate: date } });
  if (!row || !row.isPublished) return null;
  return parseCaseData(row.data);
}
