import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { emptyCase, validateCase, type CaseData } from "../lib/case-schema";
import { loadStats, recordResult } from "../lib/storage";

// Minimal in-memory localStorage for the storage helpers.
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
};
beforeEach(() => store.clear());

test("streak grows on consecutive solves, resets on a wrong accusation or a missed day", () => {
  assert.equal(recordResult("2026-12-01", true, 2, "2026-11-30").streak, 1);
  assert.equal(recordResult("2026-12-02", true, 1, "2026-12-01").streak, 2);
  assert.equal(recordResult("2026-12-03", false, 4, "2026-12-02").streak, 0);
  assert.equal(recordResult("2026-12-04", true, 3, "2026-12-03").streak, 1);
  assert.equal(recordResult("2026-12-06", true, 3, "2026-12-05").streak, 1); // skipped the 5th

  const s = loadStats();
  assert.deepEqual([s.played, s.solved, s.maxStreak], [5, 4, 2]);
  assert.deepEqual(s.byLeads, [0, 1, 1, 2, 0]);
});

test("recording the same day twice counts once", () => {
  recordResult("2026-12-01", true, 2, "2026-11-30");
  recordResult("2026-12-01", true, 2, "2026-11-30");
  assert.equal(loadStats().played, 1);
});

function playable(): CaseData {
  const c = emptyCase();
  c.title = "T";
  c.briefing = "B";
  c.leads = c.leads.map((l) => ({ ...l, label: "L", result: "R" }));
  c.keyLeadIds = ["lead1", "lead2"];
  return c;
}

test("a complete case passes the rules", () => {
  assert.deepEqual(validateCase(playable()), []);
});

test("rule breaks are reported", () => {
  const c = playable();
  c.culpritId = "nobody";
  c.keyLeadIds = ["lead1", "lead2", "lead3", "lead4"];
  c.leads = c.leads.slice(0, 5);
  const problems = validateCase(c).join(" ");
  assert.match(problems, /Culprit must be one of the suspects/);
  assert.match(problems, /Needs 8-10 leads/);
  assert.match(problems, /Mark 1-3 key leads/);
});
