"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, LogOut, Plus } from "lucide-react";
import { addDays, getCaseNumber, getLocalDateString, isSunday } from "@/lib/utils";

interface Row {
  scheduledDate: string;
  title: string;
  theme: string;
  isPublished: boolean;
  plays: number;
  solved: number;
  /** Null until a play records its leads. */
  avgLeads: number | null;
}

const DAYS_AHEAD = 21;

export default function AdminDashboard() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    fetch("/api/admin/cases").then(async (r) => {
      if (r.status === 401) return router.push("/admin/login");
      setRows(await r.json());
    });
  }, [router]);

  const today = getLocalDateString();
  const byDate = new Map((rows ?? []).map((r) => [r.scheduledDate, r]));
  const upcoming = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));
  const past = (rows ?? []).filter((r) => r.scheduledDate < today).reverse();
  const gaps = upcoming.filter((d) => !byDate.get(d)?.isPublished).length;

  const logout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <header className="flex items-center justify-between">
        <div>
          <p className="font-type text-2xl">CASE FILE · Records office</p>
          <p className="mt-1 text-sm text-paper/60">
            {rows === null ? "Loading…" : gaps === 0 ? `Every day for the next ${DAYS_AHEAD} days has a published case.` : `${gaps} of the next ${DAYS_AHEAD} days need a published case.`}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-3 sm:flex-row sm:gap-5">
          <Link href="/admin/visits" className="flex items-center gap-1.5 text-sm text-paper/60 hover:text-paper">
            <BarChart3 className="h-4 w-4" /> Visitors
          </Link>
          <button onClick={logout} className="flex items-center gap-1.5 text-sm text-paper/60 hover:text-paper">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </header>

      <h2 className="mb-2 mt-8 font-mono text-xs uppercase tracking-[0.15em] text-manila">Next {DAYS_AHEAD} days</h2>
      <ul className="divide-y divide-paper-line overflow-hidden rounded-sm bg-paper text-ink">
        {upcoming.map((date) => (
          <CaseRow key={date} date={date} row={byDate.get(date)} isToday={date === today} />
        ))}
      </ul>

      {past.length > 0 && (
        <>
          <h2 className="mb-2 mt-8 font-mono text-xs uppercase tracking-[0.15em] text-manila">Cold cases</h2>
          <ul className="divide-y divide-paper-line overflow-hidden rounded-sm bg-paper/90 text-ink">
            {past.map((r) => (
              <CaseRow key={r.scheduledDate} date={r.scheduledDate} row={r} isToday={false} />
            ))}
          </ul>
        </>
      )}
    </main>
  );
}

function CaseRow({ date, row, isToday }: { date: string; row?: Row; isToday: boolean }) {
  const label = new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return (
    <li>
      <Link href={`/admin/case/${date}`} className="flex flex-wrap items-center gap-x-4 px-4 py-3 hover:bg-paper-dim">
        <span className="w-24 shrink-0 font-mono text-xs text-ink-faint">
          {label}
          {isToday && <span className="block text-stamp">Today</span>}
          {isSunday(date) && <span className="block">Finale</span>}
        </span>
        <span className="w-12 shrink-0 font-mono text-xs text-ink-faint">#{getCaseNumber(date)}</span>
        {row ? (
          <>
            <span className="min-w-0 flex-1 truncate">
              <span className="font-medium">{row.title}</span>
              <span className="ml-2 text-sm text-ink-faint">{row.theme}</span>
            </span>
            <span className={`shrink-0 rounded-sm px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${row.isPublished ? "bg-solved/15 text-solved" : "bg-manila/40 text-ink-soft"}`}>
              {row.isPublished ? "Published" : "Draft"}
            </span>
            {row.plays > 0 && (
              <span className="mt-1 basis-full text-sm text-ink-soft sm:mt-0 sm:pl-44">
                {row.plays} played · {Math.round((row.solved / row.plays) * 100)}% solved
                {row.avgLeads !== null && ` · ${row.avgLeads.toFixed(1)} leads on average`}
              </span>
            )}
          </>
        ) : (
          <span className="flex flex-1 items-center gap-1.5 text-sm text-ink-faint">
            <Plus className="h-4 w-4" /> No case yet
          </span>
        )}
      </Link>
    </li>
  );
}
