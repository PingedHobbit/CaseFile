"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Lock } from "lucide-react";
import { BADGES, careerRank, RANKS } from "@/lib/career";
import { loadStats, type Stats } from "@/lib/storage";

export default function CareerPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  useEffect(() => setStats(loadStats()), []);

  return (
    <main className="mx-auto max-w-3xl px-4 pb-10">
      <header className="flex items-baseline justify-between py-5">
        <Link href="/" className="font-type text-2xl tracking-wide text-paper">CASE FILE</Link>
        <Link href="/" className="text-sm text-paper/60 hover:text-paper">Today&rsquo;s case</Link>
      </header>
      {stats && <Career stats={stats} />}
    </main>
  );
}

function Career({ stats }: { stats: Stats }) {
  const { points, index, rank, next } = careerRank(stats);
  const progress = next ? ((points - rank.points) / (next.points - rank.points)) * 100 : 100;
  const earned = BADGES.filter((b) => b.earned(stats)).length;

  return (
    <>
      <section className="rounded-sm bg-paper px-5 py-6 text-ink shadow-2xl sm:px-8">
        <p className="text-sm text-ink-soft">Your rank</p>
        <h1 className="mt-1 font-type text-3xl leading-tight sm:text-4xl">{rank.name}</h1>
        <div className="mt-5 h-3 rounded-sm bg-paper-dim">
          <div className="h-3 rounded-sm bg-solved" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-sm text-ink-soft">
          {next
            ? `${points} ${points === 1 ? "point" : "points"}. ${next.points - points} more to make ${next.name}.`
            : `${points} points. You've reached the top.`}
        </p>
        <ol className="mt-6 divide-y divide-paper-line border-t border-paper-line">
          {RANKS.map((r, i) => (
            <li key={r.name} className={`flex justify-between py-2 text-[15px] ${i > index ? "text-ink-soft" : i === index ? "font-medium" : ""}`}>
              <span>{r.name}{i === index && " (you)"}</span>
              <span className="font-mono text-sm">{r.points}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm leading-6 text-ink-soft">
          Solve a daily case with one lead for 4 points, two for 3, three for 2 or four for 1. Cold cases don&rsquo;t count.
        </p>
      </section>

      <h2 className="mt-8 font-type text-2xl">Badges</h2>
      <p className="mt-1 text-sm text-paper/60">{earned} of {BADGES.length} earned</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {BADGES.map((b) => {
          const has = b.earned(stats);
          const Icon = has ? BadgeCheck : Lock;
          return (
            <li key={b.name} className={`flex gap-3 rounded-sm p-4 ${has ? "bg-manila text-ink" : "border border-desk-line text-paper/70"}`}>
              <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-label={has ? "Earned" : "Not earned yet"} />
              <div>
                <h3 className="font-medium">{b.name}</h3>
                <p className="text-sm">{b.how}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
