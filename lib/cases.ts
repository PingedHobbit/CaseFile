import { prisma } from "@/lib/db";
import { parseCaseData, type CaseData } from "@/lib/case-schema";
import { addDays, isDateString, isPlayableDate, isSunday } from "@/lib/utils";

/** Loads a published, playable case for the given date, or null. */
export async function loadPlayableCase(date: unknown): Promise<CaseData | null> {
  if (!isDateString(date) || !isPlayableDate(date)) return null;
  const row = await prisma.case.findUnique({ where: { scheduledDate: date } });
  if (!row || !row.isPublished) return null;
  return parseCaseData(row.data);
}

/** For a Sunday case, the Monday-Saturday dates whose published cases carry a clue to it. */
export async function getWeekClueDates(date: string): Promise<string[]> {
  if (!isSunday(date)) return [];
  const rows = await prisma.case.findMany({
    where: { isPublished: true, scheduledDate: { gte: addDays(date, -6), lt: date } },
    orderBy: { scheduledDate: "asc" },
  });
  return rows.filter((r) => parseCaseData(r.data).weeklyClue.trim()).map((r) => r.scheduledDate);
}
