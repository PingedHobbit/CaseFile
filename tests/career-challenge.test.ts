import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { careerNews, careerPoints, careerRank, RANKS } from "../lib/career";
import { compareScores, fromChallengeHash, toChallengeHash, type Score } from "../lib/challenge";
import { loadStats, recordResult, recordVerdict, type Verdict } from "../lib/storage";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
};
beforeEach(() => store.clear());

const score: Score = { id: "0123abcd", name: "Zoë 🔎", correct: true, leads: 2, motiveCorrect: false, lies: 1 };
const lie = { suspectId: "a", line: "I was home.", leadId: "b" };
const verdict: Verdict = {
  suspectId: "a", correct: true, culpritId: "a", motive: "", solution: "", keyLeadIds: [],
  motiveCorrect: true, contradictions: [lie],
};

test("a challenge link carries a score there and back", () => {
  assert.deepEqual(fromChallengeHash(toChallengeHash(score)), score);
  assert.match(toChallengeHash(score), /^#vs=[\w-]+$/);
});

test("a damaged or made-up challenge link is ignored", () => {
  for (const hash of ["", "#other", "#vs=", "#vs=%%%", toChallengeHash(score).slice(0, 20)]) assert.equal(fromChallengeHash(hash), null);
  assert.equal(fromChallengeHash(toChallengeHash({ ...score, leads: 0 })), null);
  assert.equal(fromChallengeHash(toChallengeHash({ ...score, lies: 99 })), null);
  assert.equal(fromChallengeHash(toChallengeHash({ ...score, id: "nope" })), null);
  assert.equal(fromChallengeHash(toChallengeHash({ ...score, name: "x".repeat(500) }))?.name.length, 20);
});

test("friends are ranked by solving, then leads and motive, then lies", () => {
  const wins = (a: Partial<Score>, b: Partial<Score>) => Math.sign(compareScores({ ...score, ...a }, { ...score, ...b }));
  assert.equal(wins({ leads: 4 }, { correct: false, leads: 1 }), 1);
  assert.equal(wins({ leads: 3 }, { leads: 2 }), -1);
  assert.equal(wins({ leads: 3, motiveCorrect: true }, { leads: 2, motiveCorrect: false, lies: 1 }), 0);
  assert.equal(wins({ lies: 2 }, { lies: 1 }), 1);
  assert.equal(wins({ correct: false, leads: 1 }, { correct: false, leads: 4 }), 0);
});

test("fewer leads earn more points, and points bring promotion", () => {
  const s = { ...loadStats(), byLeads: [0, 1, 1, 1, 1] };
  assert.equal(careerPoints(s), 10);
  assert.equal(careerRank(s).rank.name, "Detective Constable");
  assert.equal(careerRank(loadStats()).rank.name, "Constable");
  assert.equal(careerRank({ ...s, byLeads: [0, 99, 0, 0, 0] }).next, null);
  assert.deepEqual([...RANKS].sort((a, b) => a.points - b.points), RANKS);
});

test("a case reports the promotion and badges it earned, once", () => {
  store.set("casefile:stats", JSON.stringify({ played: 1, solved: 1, streak: 1, maxStreak: 1, lastPlayedDate: "2026-12-19", byLeads: [0, 0, 0, 1, 0] }));
  const before = loadStats(); // saved before the career existed
  recordResult("2026-12-20", true, 1, "2026-12-19");
  recordVerdict("2026-12-20", verdict, 1);
  const after = recordVerdict("2026-12-20", verdict, 1);
  assert.deepEqual([after.motives, after.allLies, after.sundays], [1, 1, 1]);
  assert.deepEqual(careerNews(before, after), [
    "Promoted to Detective Constable",
    "New badge: Quick thinker",
    "New badge: One look",
    "New badge: Lie detector",
    "New badge: Weekend shift",
  ]);
  assert.deepEqual(careerNews(after, loadStats()), []);
});

test("a wrong accusation on a Sunday earns no solving badge", () => {
  const s = recordVerdict("2026-12-20", { ...verdict, correct: false, motiveCorrect: null }, 0);
  assert.deepEqual([s.motives, s.allLies, s.sundays], [0, 0, 0]);
});
