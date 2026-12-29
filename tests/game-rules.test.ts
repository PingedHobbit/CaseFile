import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { emptyCase, importCase, parseCaseData, rating, statementLines, validateCase, type CaseData } from "../lib/case-schema";
import { weekSunday } from "../lib/utils";
import { loadPlayState, loadStats, recordResult } from "../lib/storage";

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
  c.motive = "M";
  c.decoyMotives = ["D1", "D2"];
  c.suspects[0].statement = "I was home. I saw nobody!";
  c.contradictions = [{ suspectId: "suspect1", line: "I saw nobody!", leadId: "lead3" }];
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

test("broken motives and contradictions are reported", () => {
  const c = playable();
  c.decoyMotives = ["M", "D2"]; // same as the real one
  c.contradictions = [{ suspectId: "suspect1", line: "Not in the statement.", leadId: "gone" }];
  const problems = validateCase(c).join(" ");
  assert.match(problems, /decoy motives/);
  assert.match(problems, /not a sentence/);
  assert.match(problems, /needs a lead that disproves it/);
});

test("statements split into sentences", () => {
  assert.deepEqual(statementLines("I was home. Really? 'Quite sure!' No full stop"), [
    "I was home.",
    "Really?",
    "'Quite sure!'",
    "No full stop",
  ]);
  assert.deepEqual(statementLines(""), []);
});

test("the wrong motive costs one rank", () => {
  assert.equal(rating(true, 1, true), "Mastermind");
  assert.equal(rating(true, 1, false), "Sharp-eyed");
  assert.equal(rating(true, 4, false), "Case closed");
  assert.equal(rating(true, 2), "Sharp-eyed"); // cases without a motive question
  assert.equal(rating(false, 1), "Cold case");
});

test("cases and progress saved before these features still load", () => {
  const { decoyMotives, contradictions, weeklyClue, ...old } = playable();
  assert.deepEqual(parseCaseData(JSON.stringify(old)).contradictions, []);
  store.set("casefile:2026-12-01", JSON.stringify({ revealed: [], verdict: null }));
  assert.deepEqual(loadPlayState("2026-12-01").marks, {});
});

test("a pasted case is read with or without its date, code fence and notes", () => {
  const data = playable();
  const wrapped = "Here it is:\n```json\n" + JSON.stringify({ date: "2027-01-10", data }, null, 2) + "\n```\nThe wool clears Plum.";
  assert.deepEqual(importCase(wrapped), { date: "2027-01-10", data });
  assert.deepEqual(importCase(JSON.stringify(data)), { date: null, data });
  assert.deepEqual(importCase(JSON.stringify({ ...data, decoyMotives: ["D1", "M", "D2", "D3"] })).data.decoyMotives, ["D1", "D2"]);
});

test("an unreadable paste says what is wrong", () => {
  assert.throws(() => importCase("no json here"), /isn't valid JSON/);
  assert.throws(() => importCase('{"title": "cut off'), /isn't valid JSON/);
  const { motive, ...rest } = playable();
  assert.throws(() => importCase(JSON.stringify(rest)), /Missing or wrong: motive\./);
});

test("a week ends on its Sunday", () => {
  assert.equal(weekSunday("2026-12-14"), "2026-12-20"); // Monday
  assert.equal(weekSunday("2026-12-20"), "2026-12-20"); // Sunday
  assert.equal(weekSunday("2026-12-21"), "2026-12-27");
});
