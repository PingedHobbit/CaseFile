export const LAUNCH_DATE = process.env.NEXT_PUBLIC_LAUNCH_DATE ?? "2026-12-18";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateString(s: unknown): s is string {
  return typeof s === "string" && DATE_RE.test(s) && !Number.isNaN(Date.parse(s));
}

/** Case number: 1 on launch day, counting up one per day. */
export function getCaseNumber(date: string): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((Date.parse(date) - Date.parse(LAUNCH_DATE)) / msPerDay) + 1;
}

/** The player's own calendar date, so the case flips at their local midnight. */
export function getLocalDateString(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isSunday(date: string): boolean {
  return new Date(`${date}T00:00:00Z`).getUTCDay() === 0;
}

/** The Sunday that ends this date's Monday-to-Sunday week. */
export function weekSunday(date: string): string {
  return addDays(date, (7 - new Date(`${date}T00:00:00Z`).getUTCDay()) % 7);
}

/**
 * Players ask for their local date. Allow up to one day ahead of UTC (time
 * zones east of UTC) but no further, so future cases can't be peeked at.
 */
export function isPlayableDate(date: string): boolean {
  const utcToday = new Date().toISOString().slice(0, 10);
  return date <= addDays(utcToday, 1);
}
