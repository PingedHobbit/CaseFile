"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Share2 } from "lucide-react";
import { ACTIONS_PER_DAY, type PublicCase } from "@/lib/case-schema";
import { loadStats, type Stats, type Verdict } from "@/lib/storage";

const RATINGS = ["", "Mastermind", "Sharp-eyed", "Solid work", "Case closed"];

export function rating(correct: boolean, leadsUsed: number) {
  return correct ? RATINGS[Math.min(Math.max(leadsUsed, 1), 4)] : "Cold case";
}

interface Props {
  data: PublicCase;
  verdict: Verdict;
  leadsUsed: number;
  stats: Stats | null;
  suspectName: Record<string, string>;
}

export function VerdictPanel({ data, verdict, leadsUsed, stats, suspectName }: Props) {
  const [copied, setCopied] = useState(false);
  const s = stats ?? loadStats();
  const title = rating(verdict.correct, leadsUsed);

  const share = async () => {
    const pips = "🔎".repeat(leadsUsed) + "⬛".repeat(ACTIONS_PER_DAY - leadsUsed);
    const text = `Case File No. ${String(data.number).padStart(3, "0")} 🗂️\n${pips} ${verdict.correct ? "✅" : "❌"} ${title}\n${window.location.origin}`;
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {}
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
      <p className="mt-1 text-sm text-ink-soft">
        {verdict.correct
          ? `You named ${suspectName[verdict.culpritId]} using ${leadsUsed} of ${ACTIONS_PER_DAY} leads.`
          : `You accused ${suspectName[verdict.suspectId]}. It was ${suspectName[verdict.culpritId]}.`}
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
      </div>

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
      <p className="mt-3 text-xs text-ink-faint">A new case opens at midnight.</p>
    </motion.section>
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
