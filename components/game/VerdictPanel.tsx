"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BadgeCheck, Check, Share2 } from "lucide-react";
import { ACTIONS_PER_DAY, rating, type PublicCase } from "@/lib/case-schema";
import { careerRank } from "@/lib/career";
import { loadStats, type PlayState, type Verdict } from "@/lib/storage";
import { shareText } from "@/lib/share";
import { ChallengePanel } from "./ChallengePanel";

interface Props {
  data: PublicCase;
  verdict: Verdict;
  play: PlayState;
  isDaily: boolean;
  suspectName: Record<string, string>;
}

export function VerdictPanel({ data, verdict, play, isDaily, suspectName }: Props) {
  const leadsUsed = play.revealed.length;
  const liesCaught = play.caught.length;
  const [copied, setCopied] = useState(false);
  const [crowd, setCrowd] = useState<Record<string, number> | null>(null);
  const s = loadStats();
  const title = rating(verdict.correct, leadsUsed, verdict.motiveCorrect);
  const lies = verdict.contradictions?.length ?? 0;

  useEffect(() => {
    fetch(`/api/case/crowd?date=${data.date}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setCrowd)
      .catch(() => {});
  }, [data.date]);

  const share = async () => {
    const pips = "🔎".repeat(leadsUsed) + "⬛".repeat(ACTIONS_PER_DAY - leadsUsed);
    const text = `Case File No. ${String(data.number).padStart(3, "0")} 🗂️\n${pips} ${verdict.correct ? "✅" : "❌"} ${title}${verdict.motiveCorrect ? " · 🎭 motive" : ""}${liesCaught ? ` · 🤥 ${liesCaught}/${lies} lies` : ""}\n${window.location.origin}/?from=share`;
    if ((await shareText(text)) === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-sm bg-paper px-5 py-6 text-ink shadow-2xl sm:px-8"
    >
      <motion.div
        initial={{ scale: 1.6, opacity: 0, rotate: -14 }}
        animate={{ scale: 1, opacity: 1, rotate: -8 }}
        transition={{ delay: 0.15, type: "spring", stiffness: 260, damping: 18 }}
        className={`stamp absolute right-4 top-5 font-type text-2xl sm:text-3xl ${verdict.correct ? "text-solved" : "text-stamp"}`}
      >
        {verdict.correct ? "Solved" : "Wrong suspect"}
      </motion.div>

      <p className="font-mono text-xs uppercase tracking-wider text-ink-faint">Verdict</p>
      <p className="mt-1 max-w-[60%] font-type text-2xl leading-tight sm:max-w-none">{title}</p>
      <p className="mt-2 max-w-md text-sm leading-6 text-ink-soft">
        {verdict.correct
          ? `You named ${suspectName[verdict.culpritId]} using ${leadsUsed} of ${ACTIONS_PER_DAY} leads.`
          : `You accused ${suspectName[verdict.suspectId]}. It was ${suspectName[verdict.culpritId]}.`}
        {verdict.motiveCorrect === true && " You got the motive too."}
        {verdict.motiveCorrect === false && " The wrong motive lowered your rating."}
        {lies > 0 && ` You caught ${liesCaught} of ${lies} ${lies === 1 ? "lie" : "lies"}.`}
      </p>

      <div className="mt-5 space-y-3 border-t border-paper-line pt-4 text-[15px] leading-7">
        <p>
          <span className="font-mono text-xs uppercase tracking-wider text-ink-faint">Motive · </span>
          {verdict.motive}
        </p>
        <p>
          <span className="font-mono text-xs uppercase tracking-wider text-ink-faint">How it fits · </span>
          {verdict.solution}
        </p>
        {verdict.weeklyClue && (
          <p className="rounded-sm bg-manila/30 px-3 py-2">
            <span className="font-mono text-xs uppercase tracking-wider text-ink-faint">Loose thread · </span>
            {verdict.weeklyClue} <span className="text-ink-soft">Keep it in mind for Sunday&rsquo;s case.</span>
          </p>
        )}
      </div>

      {play.news.length > 0 && (
        <ul className="mt-5 space-y-1 rounded-sm bg-solved/10 px-3 py-2.5 text-[15px] font-medium text-solved">
          {play.news.map((n) => (
            <li key={n} className="flex items-center gap-2">
              <BadgeCheck className="h-4 w-4 shrink-0" /> {n}
            </li>
          ))}
        </ul>
      )}

      <ChallengePanel data={data} verdict={verdict} play={play} />

      {crowd && <Crowd crowd={crowd} verdict={verdict} suspectName={suspectName} />}

      <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-paper-line pt-4">
        <dl className="flex gap-5 font-mono text-xs text-ink-soft">
          <Stat label="Played" value={s.played} />
          <Stat label="Solved" value={s.played ? `${Math.round((s.solved / s.played) * 100)}%` : "–"} />
          <Stat label="Streak" value={s.streak} />
          <Stat label="Best" value={s.maxStreak} />
        </dl>
        <button
          onClick={share}
          className="ml-auto flex items-center gap-2 rounded-sm bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-soft"
        >
          {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
          {copied ? "Copied" : "Share result"}
        </button>
      </div>
      {s.played > 0 && (
        <div className="mt-5">
          <h3 className="font-mono text-xs uppercase tracking-wider text-ink-faint">Leads you needed</h3>
          <div className="mt-2 space-y-1.5">
            {[1, 2, 3, 4].map((n) => (
              <Bar key={n} label={`${n} ${n === 1 ? "lead" : "leads"}`} value={s.byLeads[n]} total={s.played} />
            ))}
            <Bar label="Unsolved" value={s.played - s.solved} total={s.played} />
          </div>
        </div>
      )}
      <p className="mt-4 text-xs text-ink-faint">
        You&rsquo;re a {careerRank(s).rank.name}.{" "}
        <Link href="/career" className="underline underline-offset-2 hover:text-ink">Your career</Link>
      </p>
      <p className="mt-1 text-xs text-ink-faint">
        {isDaily ? "A new case opens at midnight. " : "Cold cases don't count towards your stats or streak. "}
        <Link href="/archive" className="underline underline-offset-2 hover:text-ink">Cold cases</Link>
      </p>
    </motion.section>
  );
}

function Crowd({ crowd, verdict, suspectName }: { crowd: Record<string, number>; verdict: Verdict; suspectName: Record<string, string> }) {
  const total = Object.values(crowd).reduce((a, b) => a + b, 0);
  if (total === 0) return null;
  const solved = Math.round((crowd[verdict.culpritId] / total) * 100);
  return (
    <div className="mt-5 border-t border-paper-line pt-4">
      <h3 className="font-mono text-xs uppercase tracking-wider text-ink-faint">How everyone did</h3>
      <p className="mt-1 text-sm text-ink-soft">
        {total === 1 ? "You're the first detective to close this case." : `${solved}% of ${total} detectives solved it.`}
      </p>
      {total > 1 && (
        <div className="mt-2 space-y-1.5">
          {Object.entries(crowd).map(([id, n]) => (
            <Bar key={id} label={suspectName[id]} value={n} total={total} highlight={id === verdict.culpritId} />
          ))}
        </div>
      )}
    </div>
  );
}

function Bar({ label, value, total, highlight }: { label: string; value: number; total: number; highlight?: boolean }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-2 text-sm">
      <span className="truncate">{label}</span>
      <span className="h-3 rounded-sm bg-paper-dim">
        <span className={`block h-3 rounded-sm ${highlight ? "bg-solved" : "bg-ink-faint"}`} style={{ width: `${(value / total) * 100}%` }} />
      </span>
      <span className="text-right font-mono text-xs text-ink-soft">{value}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="uppercase tracking-wider">{label}</dt>
      <dd className="font-type text-xl text-ink">{value}</dd>
    </div>
  );
}
