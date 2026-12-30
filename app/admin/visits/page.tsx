"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { VisitReport } from "@/lib/visits";

const SOURCE_NAMES: Record<string, string> = {
  direct: "Direct or unknown",
  challenge: "Challenge links",
  share: "Shared results",
  "before-tracking": "Played before tracking",
};

export default function VisitsPage() {
  const router = useRouter();
  const [days, setDays] = useState(7);
  const [report, setReport] = useState<VisitReport | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setFailed(false);
    fetch(`/api/admin/visits?days=${days}`)
      .then(async (r) => {
        if (r.status === 401) return router.push("/admin/login");
        if (!r.ok) throw new Error();
        const data = await r.json();
        if (current) setReport(data);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [days, router]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/admin" className="text-sm text-paper/60 hover:text-paper">Back to cases</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-type text-2xl">Visitors</h1>
        <div className="flex gap-2">
          {[7, 28].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              aria-pressed={days === d}
              className={`rounded-sm px-3 py-1.5 text-sm ${days === d ? "bg-manila text-ink" : "border border-desk-line text-paper/80 hover:bg-desk-raised"}`}
            >
              {d} days
            </button>
          ))}
        </div>
      </div>

      {failed && <p className="mt-6">Couldn&rsquo;t load the visitor numbers. Refresh to try again.</p>}
      {report && report.byDay.length === 0 && <p className="mt-6 text-paper/80">No visits counted in the last {days} days.</p>}
      {report && report.byDay.length > 0 && (
        <>
          <Table title="Where players first came from" first="Source" rows={report.bySource.map((r) => ({ ...r, key: SOURCE_NAMES[r.key] ?? r.key }))} />
          <Table
            title="Day by day"
            first="Day"
            rows={report.byDay.map((r) => ({
              ...r,
              key: new Date(`${r.key}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
            }))}
          />
        </>
      )}

      <section className="mt-8 max-w-prose space-y-2 text-sm leading-6 text-paper/70">
        <p>
          To track a link, add <code className="whitespace-nowrap font-mono text-manila">?from=</code> and a name to your game&rsquo;s address, such as{" "}
          <code className="whitespace-nowrap font-mono text-manila">?from=instagram</code> or <code className="whitespace-nowrap font-mono text-manila">?from=reel-1</code>.
        </p>
        <p>
          Each browser counts once a day, under the source of its first visit. Started means they followed a lead, finished means they made an
          accusation. Your own visits don&rsquo;t count while you&rsquo;re signed in here.
        </p>
      </section>
    </main>
  );
}

function Table({ title, first, rows }: { title: string; first: string; rows: VisitReport["byDay"] }) {
  return (
    <section className="mt-8">
      <h2 className="mb-2 font-medium">{title}</h2>
      <div className="overflow-x-auto rounded-sm bg-paper text-ink">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-paper-line text-right text-ink-soft [&>th]:px-2 [&>th]:py-2 sm:[&>th]:px-3 [&>th]:font-normal">
              <th scope="col" className="text-left">{first}</th>
              <th scope="col">New</th>
              <th scope="col">Returning</th>
              <th scope="col">Started</th>
              <th scope="col">Finished</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-paper-line">
            {rows.map((r) => {
              const visits = r.new + r.returning;
              return (
                <tr key={r.key} className="text-right tabular-nums align-top [&>td]:px-2 [&>td]:py-2.5 sm:[&>td]:px-3">
                  <th scope="row" className="px-2 py-2.5 text-left font-medium sm:px-3">{r.key}</th>
                  <td>{r.new}</td>
                  <td>{r.returning}</td>
                  <td>{r.started}<Share part={r.started} of={visits} /></td>
                  <td>{r.finished}<Share part={r.finished} of={r.started} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-paper/60">Started is a share of visits. Finished is a share of those who started.</p>
    </section>
  );
}

function Share({ part, of }: { part: number; of: number }) {
  return of > 0 ? <span className="block text-ink-soft sm:ml-1.5 sm:inline-block sm:w-10">{Math.round((part / of) * 100)}%</span> : null;
}
