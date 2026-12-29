import type { Contradiction } from "@/lib/case-schema";
import type { Score } from "@/lib/challenge";
import { isSunday } from "@/lib/utils";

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
  /** Friends' results for this case, from challenge links. */
  rivals: Score[];
  /** Promotions and badges this case earned. */
  news: string[];
}

export const EMPTY_PLAY: PlayState = {
  revealed: [],
  verdict: null,
  marks: {},
  caught: [],
  misses: 0,
  pending: null,
  playId: null,
  rivals: [],
  news: [],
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
  /** Cases with the right motive named. */
  motives: number;
  /** Cases with every lie caught. */
  allLies: number;
  /** Sunday cases solved. */
  sundays: number;
  lastVerdictDate: string | null;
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
  const empty: Stats = {
    played: 0,
    solved: 0,
    streak: 0,
    maxStreak: 0,
    lastPlayedDate: null,
    byLeads: [0, 0, 0, 0, 0],
    motives: 0,
    allLies: 0,
    sundays: 0,
    lastVerdictDate: null,
  };
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return { ...empty, ...JSON.parse(raw) }; // stats saved before the career existed lack its fields
  } catch {}
  return empty;
}

const NAME_KEY = "casefile:name";
export const loadName = () => localStorage.getItem(NAME_KEY) ?? "";
export const saveName = (name: string) => localStorage.setItem(NAME_KEY, name);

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

/** Counts towards badges, once the motive is settled. Separate from recordResult, which runs at the accusation. */
export function recordVerdict(date: string, verdict: Verdict, liesCaught: number): Stats {
  const s = loadStats();
  if (s.lastVerdictDate === date) return s; // already counted
  const lies = verdict.contradictions?.length ?? 0;
  if (verdict.motiveCorrect) s.motives += 1;
  if (lies > 0 && liesCaught >= lies) s.allLies += 1;
  if (verdict.correct && isSunday(date)) s.sundays += 1;
  s.lastVerdictDate = date;
  localStorage.setItem(STATS_KEY, JSON.stringify(s));
  return s;
}
