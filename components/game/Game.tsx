"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Gavel, HelpCircle, Loader2 } from "lucide-react";
import type { PublicCase } from "@/lib/case-schema";
import { ACTIONS_PER_DAY } from "@/lib/case-schema";
import { addDays, getLocalDateString } from "@/lib/utils";
import { loadPlayState, recordResult, savePlayState, type PlayState, type Stats } from "@/lib/storage";
import { SuspectCard } from "./SuspectCard";
import { LeadBoard } from "./LeadBoard";
import { VerdictPanel } from "./VerdictPanel";
import { HowToPlay } from "./HowToPlay";

type LoadState = { status: "loading" } | { status: "missing" } | { status: "ready"; data: PublicCase };

export function Game() {
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [play, setPlay] = useState<PlayState>({ revealed: [], verdict: null });
  const [stats, setStats] = useState<Stats | null>(null);
  const [pendingLead, setPendingLead] = useState<string | null>(null);
  const [accusing, setAccusing] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const date = getLocalDateString();
    fetch(`/api/case/today?date=${date}`)
      .then(async (r) => {
        if (!r.ok) return setLoad({ status: "missing" });
        const data = (await r.json()) as PublicCase;
        setPlay(loadPlayState(date));
        setLoad({ status: "ready", data });
        if (!localStorage.getItem("casefile:seen-help")) {
          setShowHelp(true);
          localStorage.setItem("casefile:seen-help", "1");
        }
      })
      .catch(() => setLoad({ status: "missing" }));
  }, []);

  const data = load.status === "ready" ? load.data : null;
  const actionsLeft = ACTIONS_PER_DAY - play.revealed.length;
  const finished = play.verdict !== null;

  const update = useCallback(
    (next: PlayState) => {
      if (!data) return;
      setPlay(next);
      savePlayState(data.date, next);
    },
    [data]
  );

  const followLead = async (leadId: string) => {
    if (!data || finished || actionsLeft <= 0 || pendingLead) return;
    if (play.revealed.some((r) => r.leadId === leadId)) return;
    setPendingLead(leadId);
    setError("");
    try {
      const r = await fetch("/api/case/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: data.date, leadId }),
      });
      if (!r.ok) throw new Error();
      const { result } = await r.json();
      update({ ...play, revealed: [...play.revealed, { leadId, result }] });
    } catch {
      setError("That lead went cold. Check your connection and try again.");
    } finally {
      setPendingLead(null);
    }
  };

  const accuse = async () => {
    if (!data || !chosen) return;
    setSubmitting(true);
    setError("");
    try {
      const r = await fetch("/api/case/accuse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: data.date, suspectId: chosen }),
      });
      if (!r.ok) throw new Error();
      const v = await r.json();
      update({ ...play, verdict: { suspectId: chosen, ...v } });
      setStats(recordResult(data.date, v.correct, play.revealed.length, addDays(data.date, -1)));
      setAccusing(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("The accusation didn't go through. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const suspectName = useMemo(
    () => Object.fromEntries((data?.suspects ?? []).map((s) => [s.id, s.name])),
    [data]
  );

  if (load.status === "loading") {
    return (
      <Shell onHelp={() => setShowHelp(true)}>
        <div className="flex justify-center py-24 text-paper/60">
          <Loader2 className="h-6 w-6 animate-spin" aria-label="Loading today's case" />
        </div>
      </Shell>
    );
  }

  if (load.status === "missing" || !data) {
    return (
      <Shell onHelp={() => setShowHelp(true)}>
        <div className="rounded-sm bg-paper p-8 text-center text-ink shadow-xl">
          <p className="font-type text-2xl">No case on file today.</p>
          <p className="mt-2 text-ink-soft">The detectives are off duty. Check back tomorrow.</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell onHelp={() => setShowHelp(true)} number={data.number}>
      {/* Verdict sits at the top once the case is closed */}
      {play.verdict && (
        <VerdictPanel
          data={data}
          verdict={play.verdict}
          leadsUsed={play.revealed.length}
          stats={stats}
          suspectName={suspectName}
        />
      )}

      {/* The folder: briefing */}
      <section className="relative mt-6">
        <div className="absolute -top-6 left-4 rounded-t-md bg-manila px-4 pb-2 pt-1.5 font-mono text-xs uppercase tracking-wider text-ink">
          {data.theme}
        </div>
        <div className="rounded-sm rounded-tl-none bg-manila p-2 shadow-2xl">
          <div className="ruled rounded-sm bg-paper px-5 py-6 text-ink sm:px-8">
            <p className="font-mono text-xs text-ink-faint">{data.setting}</p>
            <h1 className="mt-1 font-type text-3xl leading-tight sm:text-4xl">{data.title}</h1>
            <p className="mt-4 text-[15px] leading-7 text-ink-soft">{data.briefing}</p>
          </div>
        </div>
      </section>

      {/* Suspects */}
      <section className="mt-8">
        <SectionHeading>
          {accusing ? "Who did it? Pick a suspect." : "The suspects"}
        </SectionHeading>
        <div className="grid gap-3 sm:grid-cols-3">
          {data.suspects.map((s) => (
            <SuspectCard
              key={s.id}
              suspect={s}
              selectable={accusing}
              selected={chosen === s.id}
              outcome={
                play.verdict
                  ? s.id === play.verdict.culpritId
                    ? "culprit"
                    : s.id === play.verdict.suspectId
                      ? "wrong"
                      : "cleared"
                  : null
              }
              onSelect={() => setChosen(s.id)}
            />
          ))}
        </div>
      </section>

      {/* Leads */}
      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between">
          <SectionHeading className="mb-0">Leads</SectionHeading>
          <ActionPips left={finished ? 0 : actionsLeft} used={play.revealed.length} />
        </div>
        <LeadBoard
          leads={data.leads}
          revealed={play.revealed}
          pendingLead={pendingLead}
          disabled={finished || actionsLeft <= 0 || accusing}
          keyLeadIds={play.verdict?.keyLeadIds ?? []}
          onFollow={followLead}
        />
      </section>

      {error && <p className="mt-4 text-center text-sm text-stamp-dark bg-paper rounded-sm py-2">{error}</p>}

      {/* Accusation bar */}
      {!finished && (
        <div className="sticky bottom-0 -mx-4 mt-8 border-t border-desk-line bg-desk/95 px-4 py-3 backdrop-blur">
          {accusing ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setAccusing(false);
                  setChosen(null);
                }}
                className="rounded-sm border border-desk-line px-4 py-3 text-sm text-paper/80 hover:bg-desk-raised"
              >
                Back
              </button>
              <button
                onClick={accuse}
                disabled={!chosen || submitting}
                className="flex flex-1 items-center justify-center gap-2 rounded-sm bg-stamp px-4 py-3 font-medium text-paper transition-colors hover:bg-stamp-dark disabled:opacity-40"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gavel className="h-4 w-4" />}
                {chosen ? `Accuse ${suspectName[chosen]}` : "Choose a suspect above"}
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setAccusing(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              disabled={play.revealed.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-sm bg-stamp px-4 py-3 font-medium text-paper transition-colors hover:bg-stamp-dark disabled:bg-desk-raised disabled:text-paper/40"
            >
              <Gavel className="h-4 w-4" />
              {play.revealed.length === 0 ? "Follow a lead before you accuse" : "Make your accusation"}
            </button>
          )}
          <p className="mt-2 text-center text-xs text-paper/50">
            {accusing
              ? "One accusation only. The fewer leads you used, the better your rating."
              : actionsLeft > 0
                ? `${actionsLeft} of ${ACTIONS_PER_DAY} leads left. Accuse whenever you're sure.`
                : "Out of leads. Time to name the culprit."}
          </p>
        </div>
      )}

      <AnimatePresence>{showHelp && <HowToPlay onClose={() => setShowHelp(false)} />}</AnimatePresence>
    </Shell>
  );
}

function Shell({ children, onHelp, number }: { children: React.ReactNode; onHelp: () => void; number?: number }) {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-6">
      <header className="flex items-center justify-between py-5">
        <div className="flex items-baseline gap-3">
          <span className="font-type text-2xl tracking-wide text-paper">CASE FILE</span>
          {number !== undefined && (
            <span className="font-mono text-xs text-manila">No. {String(number).padStart(3, "0")}</span>
          )}
        </div>
        <button
          onClick={onHelp}
          className="rounded-full p-2 text-paper/60 transition-colors hover:bg-desk-raised hover:text-paper"
          aria-label="How to play"
        >
          <HelpCircle className="h-5 w-5" />
        </button>
      </header>
      {children}
    </main>
  );
}

function SectionHeading({ children, className = "mb-3" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`font-mono text-xs uppercase tracking-[0.15em] text-manila ${className}`}>{children}</h2>;
}

function ActionPips({ left, used }: { left: number; used: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`${left} leads left`}>
      {Array.from({ length: ACTIONS_PER_DAY }, (_, i) => (
        <motion.span
          key={i}
          layout
          className={`h-2.5 w-2.5 rounded-full border ${
            i < used ? "border-paper/30 bg-transparent" : i < used + left ? "border-manila bg-manila" : "border-paper/20"
          }`}
        />
      ))}
    </div>
  );
}
