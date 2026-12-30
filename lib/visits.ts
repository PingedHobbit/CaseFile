import { loadStats } from "@/lib/storage";
import { getLocalDateString } from "@/lib/utils";

/**
 * Anonymous visit counts. The browser works out whether it's new and where it
 * first came from, then sends only that. The server adds one to a daily total,
 * so no visitor id exists anywhere and nobody can be followed between days.
 */
export const VISIT_EVENTS = ["new", "returning", "started", "finished"] as const;
export type VisitEvent = (typeof VISIT_EVENTS)[number];
export type VisitCounts = Record<VisitEvent, number>;

/** What /api/admin/visits returns. */
export interface VisitReport {
  bySource: (VisitCounts & { key: string })[];
  byDay: (VisitCounts & { key: string })[];
}

const SOURCE_RE = /^[a-z0-9-]{1,30}$/;
export const isSource = (s: unknown): s is string => typeof s === "string" && SOURCE_RE.test(s);

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30).replace(/^-+|-+$/g, "");

const KNOWN_SITES = ["instagram", "facebook", "reddit", "tiktok", "youtube", "google", "bing", "duckduckgo"];

/** A ?from= tag wins, then a challenge link, then the site that linked here. */
export function visitSource(url: { search: string; hash: string; host: string }, referrer: string): string {
  const tag = slug(new URLSearchParams(url.search).get("from") ?? "");
  if (tag) return tag;
  if (url.hash.startsWith("#vs=")) return "challenge";
  try {
    const { host, hostname } = new URL(referrer);
    if (host === url.host) return "direct";
    return KNOWN_SITES.find((s) => hostname.split(".").includes(s)) ?? (slug(hostname.replace(/^www\./, "")) || "direct");
  } catch {
    return "direct"; // typed in, bookmarked, or the app hides where the link was
  }
}

interface Visitor {
  /** Where this browser first came from. */
  source: string;
  day: string;
  /** Events already counted that day. */
  sent: VisitEvent[];
}

const KEY = "casefile:visitor";

function load(): Visitor | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

function count(v: Visitor, event: VisitEvent) {
  localStorage.setItem(KEY, JSON.stringify({ ...v, sent: [...v.sent, event] }));
  // Counting must never get in the way of the game, so failures are ignored.
  fetch("/api/visit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date: v.day, source: v.source, event }),
    keepalive: true,
  }).catch(() => {});
}

/** Counts one visit per browser per day. */
export function countVisit(url: Pick<Location, "search" | "hash" | "host">, referrer: string) {
  const day = getLocalDateString();
  const known = load();
  if (known?.day === day) return;
  if (known) return count({ source: known.source, day, sent: [] }, "returning");
  // Someone who played before visits were counted isn't new.
  if (loadStats().played > 0) return count({ source: "before-tracking", day, sent: [] }, "returning");
  count({ source: visitSource(url, referrer), day, sent: [] }, "new");
}

/** Counts the first lead and first accusation of the day. */
export function countPlay(event: "started" | "finished") {
  const v = load();
  if (!v || v.day !== getLocalDateString() || v.sent.includes(event)) return;
  // A case begun before midnight was counted as started yesterday.
  if (event === "finished" && !v.sent.includes("started")) return;
  count(v, event);
}
