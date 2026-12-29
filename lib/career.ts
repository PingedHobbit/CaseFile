import type { Stats } from "@/lib/storage";

/** Points only ever go up, so nobody is demoted. */
export const RANKS = [
  { name: "Constable", points: 0 },
  { name: "Detective Constable", points: 6 },
  { name: "Detective Sergeant", points: 20 },
  { name: "Detective Inspector", points: 50 },
  { name: "Chief Inspector", points: 100 },
];

/** 4 points for a daily case solved with one lead, down to 1 for four leads. */
export function careerPoints(s: Stats): number {
  return s.byLeads.reduce((sum, solves, leads) => sum + (leads ? solves * (5 - leads) : 0), 0);
}

export function careerRank(s: Stats) {
  const points = careerPoints(s);
  const index = RANKS.filter((r) => r.points <= points).length - 1;
  return { points, index, rank: RANKS[index], next: RANKS[index + 1] ?? null };
}

export const BADGES: { name: string; how: string; earned: (s: Stats) => boolean }[] = [
  { name: "First collar", how: "Solve your first case", earned: (s) => s.solved >= 1 },
  { name: "Quick thinker", how: "Solve a case with two leads or fewer", earned: (s) => s.byLeads[1] + s.byLeads[2] >= 1 },
  { name: "One look", how: "Solve a case with a single lead", earned: (s) => s.byLeads[1] >= 1 },
  { name: "Lie detector", how: "Catch every lie in a case", earned: (s) => s.allLies >= 1 },
  { name: "Mind reader", how: "Name the right motive in 5 cases", earned: (s) => s.motives >= 5 },
  { name: "Weekend shift", how: "Solve a Sunday case", earned: (s) => s.sundays >= 1 },
  { name: "Week on the beat", how: "Reach a 7-day streak", earned: (s) => s.maxStreak >= 7 },
  { name: "Never off duty", how: "Reach a 30-day streak", earned: (s) => s.maxStreak >= 30 },
  { name: "Old hand", how: "Solve 50 cases", earned: (s) => s.solved >= 50 },
];

/** What changed between two sets of stats, ready to show the player. */
export function careerNews(before: Stats, after: Stats): string[] {
  const rank = careerRank(after);
  return [
    ...(rank.index > careerRank(before).index ? [`Promoted to ${rank.rank.name}`] : []),
    ...BADGES.filter((b) => b.earned(after) && !b.earned(before)).map((b) => `New badge: ${b.name}`),
  ];
}
