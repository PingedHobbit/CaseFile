"use client";

import Link from "next/link";
import { loadPlayState } from "@/lib/storage";

/** Sunday only: the loose threads this player found by closing the week's cases. */
export function WeekClues({ dates }: { dates: string[] }) {
  const verdicts = dates.map((d) => loadPlayState(d).verdict);
  const clues = verdicts.flatMap((v) => (v?.weeklyClue ? [v.weeklyClue] : []));
  const missing = verdicts.filter((v) => !v).length;

  return (
    <section className="mt-6 rounded-sm border border-manila/40 bg-desk-raised p-4 text-paper">
      <h2 className="font-type text-xl">This week&rsquo;s loose threads</h2>
      {clues.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] leading-6 text-paper/85">
          {clues.map((c) => <li key={c}>{c}</li>)}
        </ul>
      )}
      {missing > 0 && (
        <p className="mt-2 text-sm text-paper/60">
          {missing} still to find.{" "}
          <Link href="/archive" className="underline underline-offset-4 hover:text-paper">Close this week&rsquo;s cases</Link> to collect them.
        </p>
      )}
    </section>
  );
}
