import { ACTIONS_PER_DAY, MAX_LIES } from "@/lib/case-schema";

/** One player's finished case, as carried in a challenge link. Never says who they accused. */
export interface Score {
  /** First 8 characters of the play id, so the same play isn't listed twice. */
  id: string;
  name: string;
  correct: boolean;
  leads: number;
  motiveCorrect: boolean | null;
  lies: number;
}

export const MAX_NAME = 20;
const HASH_KEY = "#vs=";

/**
 * The score sits after the #, which browsers don't send to the server, and is
 * encoded so a friend doesn't read the result before playing.
 */
export function toChallengeHash(s: Score): string {
  const json = JSON.stringify([s.id, s.name, s.correct, s.leads, s.motiveCorrect, s.lies]);
  const binary = Array.from(new TextEncoder().encode(json), (b) => String.fromCharCode(b)).join("");
  return HASH_KEY + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Reads a challenge link's hash. Null if there isn't one or it's damaged. */
export function fromChallengeHash(hash: string): Score | null {
  if (!hash.startsWith(HASH_KEY)) return null;
  try {
    const binary = atob(hash.slice(HASH_KEY.length).replace(/-/g, "+").replace(/_/g, "/"));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    const [id, name, correct, leads, motiveCorrect, lies] = JSON.parse(json);
    const ok =
      typeof id === "string" &&
      /^[0-9a-f]{8}$/.test(id) &&
      typeof name === "string" &&
      typeof correct === "boolean" &&
      Number.isInteger(leads) && leads >= 1 && leads <= ACTIONS_PER_DAY &&
      (motiveCorrect === null || typeof motiveCorrect === "boolean") &&
      Number.isInteger(lies) && lies >= 0 && lies <= MAX_LIES;
    return ok ? { id, name: name.trim().slice(0, MAX_NAME), correct, leads, motiveCorrect, lies } : null;
  } catch {
    return null;
  }
}

type Result = Omit<Score, "id" | "name">;

/**
 * Above 0 if `a` did better, below 0 if `b` did, 0 for a draw. Solving it comes
 * first, then fewer leads (a wrong motive counts as one more), then lies caught.
 */
export function compareScores(a: Result, b: Result): number {
  if (a.correct !== b.correct) return a.correct ? 1 : -1;
  if (!a.correct) return 0;
  const cost = (s: Result) => s.leads + (s.motiveCorrect === false ? 1 : 0);
  return cost(b) - cost(a) || a.lies - b.lies;
}
