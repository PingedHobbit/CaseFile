import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { countPlay, countVisit, isSource, visitSource } from "../lib/visits";
import { addDays, getLocalDateString } from "../lib/utils";

const store = new Map<string, string>();
const sent: string[] = [];
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
};
(globalThis as any).fetch = async (_: string, init: { body: string }) => {
  const { source, event } = JSON.parse(init.body);
  sent.push(`${source}:${event}`);
};
beforeEach(() => {
  store.clear();
  sent.length = 0;
});

const url = (search = "", hash = "") => ({ search, hash, host: "game.test" });
const tomorrow = () => {
  const v = JSON.parse(store.get("casefile:visitor")!);
  store.set("casefile:visitor", JSON.stringify({ ...v, day: addDays(getLocalDateString(), -1) }));
};

test("the source is the tag, then a challenge link, then the linking site", () => {
  assert.equal(visitSource(url("?from=Reel 1!", "#vs=abc"), "https://www.reddit.com/"), "reel-1");
  assert.equal(visitSource(url("", "#vs=abc"), "https://www.reddit.com/"), "challenge");
  assert.equal(visitSource(url(), "https://l.instagram.com/?u=x"), "instagram");
  assert.equal(visitSource(url(), "https://www.google.co.uk/"), "google");
  assert.equal(visitSource(url(), "https://www.daily-games.com/list"), "daily-games-com");
  assert.equal(visitSource(url(), "https://game.test/archive"), "direct");
  assert.equal(visitSource(url("?from=!!!"), ""), "direct");
  const long = visitSource(url(`?from=${"a".repeat(29)} b`), "");
  assert.ok(isSource(long) && !long.endsWith("-"));
});

test("a browser counts once a day and keeps its first source", () => {
  countVisit(url("?from=instagram"), "");
  countVisit(url("?from=reddit"), "");
  countPlay("started");
  countPlay("started");
  countPlay("finished");
  tomorrow();
  countPlay("finished"); // begun before midnight
  countVisit(url("?from=reddit"), "");
  countPlay("finished"); // nothing started today
  assert.deepEqual(sent, ["instagram:new", "instagram:started", "instagram:finished", "instagram:returning"]);
});

test("someone who played before tracking counts as returning", () => {
  store.set("casefile:stats", JSON.stringify({ played: 3, byLeads: [0, 1, 1, 1, 0] }));
  countVisit(url("?from=instagram"), "");
  assert.deepEqual(sent, ["before-tracking:returning"]);
});
