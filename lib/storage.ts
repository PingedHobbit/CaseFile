import type { Contradiction } from "@/lib/case-schema";

export interface RevealedLead {
  leadId: string;
  result: string;
}

export interface Verdict {
  suspectId: string;
  correct: boolean;
  culpritId: string;
  motive: string;
  solution: string;
  keyLeadIds: string[];
  // Missing on verdicts saved before these features existed.
  motiveCorrect?: boolean | null;
  contradictions?: Contradiction[];
  weeklyClue?: string;
}

export type Mark = "suspicious" | "cleared";

export interface PlayState {
  revealed: RevealedLead[];
  verdict: Verdict | null;
  /** Notebook marks by suspect id; no entry means unsure. */
  marks: Record<string, Mark>;
  /** Lies the player has proved. */
  caught: Contradiction[];
  misses: number;
  /** Right suspect named, motive still to choose. */
  pending: { suspectId: string; motives: string[] } | null;
  playId: string | null;
}

export const EMPTY_PLAY: PlayState = {
  revealed: [],
  verdict: null,
  marks: {},
  caught: [],
  misses: 0,
  pending: null,
  playId: null,
};

/** randomUUID needs HTTPS; this also works over plain http on a LAN. */
export function newPlayId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

export interface Stats {
  played: number;
  solved: number;
  streak: number;
  maxStreak: number;
  lastPlayedDate: string | null;
  /** Solves by number of leads used (index 1-4); index 0 unused. */
  byLeads: number[];
}

const stateKey = (date: string) => `casefile:${date}`;
const STATS_KEY = "casefile:stats";

export function loadPlayState(date: string): PlayState {
  try {
    const raw = localStorage.getItem(stateKey(date));
    if (raw) return { ...EMPTY_PLAY, ...JSON.parse(raw) };
  } catch {}
  return EMPTY_PLAY;
}

export function savePlayState(date: string, s: PlayState) {
  localStorage.setItem(stateKey(date), JSON.stringify(s));
}

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return JSON.parse(raw) as Stats;
  } catch {}
  return { played: 0, solved: 0, streak: 0, maxStreak: 0, lastPlayedDate: null, byLeads: [0, 0, 0, 0, 0] };
}

/** Records a finished case. A streak continues only across consecutive days. */
export function recordResult(date: string, correct: boolean, leadsUsed: number, previousDate: string): Stats {
  const s = loadStats();
  if (s.lastPlayedDate === date) return s; // already counted
  s.played += 1;
  if (correct) {
    s.solved += 1;
    s.streak = s.lastPlayedDate === previousDate ? s.streak + 1 : 1;
    s.maxStreak = Math.max(s.maxStreak, s.streak);
    s.byLeads[Math.min(Math.max(leadsUsed, 1), 4)] += 1;
  } else {
    s.streak = 0;
  }
  s.lastPlayedDate = date;
  localStorage.setItem(STATS_KEY, JSON.stringify(s));
  return s;
}
