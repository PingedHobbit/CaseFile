"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getLocalDateString } from "@/lib/utils";
import { loadPlayState } from "@/lib/storage";

interface Row {
  date: string;
  number: number;
  title: string;
  theme: string;
}

export default function ArchivePage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(`/api/case/archive?before=${getLocalDateString()}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setRows)
      .catch(() => setFailed(true));
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 pb-10">
      <header className="flex items-baseline justify-between py-5">
        <Link href="/" className="font-type text-2xl tracking-wide text-paper">CASE FILE</Link>
        <Link href="/" className="text-sm text-paper/60 hover:text-paper">Today&rsquo;s case</Link>
      </header>
      <h1 className="font-type text-3xl">Cold cases</h1>
      <p className="mt-1 text-sm text-paper/60">Play any you missed. They don&rsquo;t count towards your stats or streak.</p>

      {failed && <p className="mt-6">Couldn&rsquo;t open the cold cases. Refresh to try again.</p>}
      {rows?.length === 0 && <p className="mt-6 text-paper/80">No cold cases yet. Come back tomorrow.</p>}
      {rows && rows.length > 0 && (
        <ul className="mt-6 divide-y divide-paper-line overflow-hidden rounded-sm bg-paper text-ink">
          {rows.map((r) => {
            const { verdict, pending, revealed } = loadPlayState(r.date);
            const status = verdict ? (verdict.correct ? "Solved" : "Unsolved") : pending || revealed.length ? "In progress" : "";
            return (
              <li key={r.date}>
                <Link href={`/case/${r.date}`} className="flex items-baseline gap-4 px-4 py-3 hover:bg-paper-dim">
                  <span className="w-20 shrink-0 text-sm text-ink-faint">
                    {new Date(`${r.date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{r.title}</span> <span className="text-sm text-ink-faint">{r.theme}</span>
                  </span>
                  <span className={`shrink-0 text-sm ${status === "Solved" ? "text-solved" : "text-ink-soft"}`}>{status}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
