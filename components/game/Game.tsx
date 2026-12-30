"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { Archive, ArrowDown, BadgeCheck, Gavel, HelpCircle, Loader2 } from "lucide-react";
import { ACTIONS_PER_DAY, MAX_MISSES, type PublicCase } from "@/lib/case-schema";
import { addDays, getLocalDateString } from "@/lib/utils";
import { countPlay, countVisit } from "@/lib/visits";
import { careerNews } from "@/lib/career";
import { fromChallengeHash } from "@/lib/challenge";
import { EMPTY_PLAY, loadPlayState, loadStats, newPlayId, recordResult, recordVerdict, savePlayState, type Mark, type PlayState } from "@/lib/storage";
import { SuspectCard } from "./SuspectCard";
import { LeadBoard } from "./LeadBoard";
import { VerdictPanel } from "./VerdictPanel";
import { HowToPlay } from "./HowToPlay";
import { MotivePanel } from "./MotivePanel";
import { WeekClues } from "./WeekClues";

type LoadState = { status: "loading" } | { status: "missing" } | { status: "early" } | { status: "ready"; data: PublicCase };

async function post(path: string, body: object) {
  const r = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error();
  return r.json();
}

/** Today's case, or an archived one when `date` is given. */
export function Game({ date: archiveDate }: { date?: string }) {
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [play, setPlay] = useState<PlayState>(EMPTY_PLAY);
  const [isDaily, setIsDaily] = useState(true);
  const [pendingLead, setPendingLead] = useState<string | null>(null);
  const [accusing, setAccusing] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [line, setLine] = useState<{ suspectId: string; text: string } | null>(null);
  const [note, setNote] = useState("");
  const [showHelp, setShowHelp] = useState(false);
  const [leadsHidden, setLeadsHidden] = useState(false);
  const leadsRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const today = getLocalDateString();
    const date = archiveDate ?? today;
    setIsDaily(date === today);
    countVisit(window.location, document.referrer);
    // A friend further east can share a case before it opens here. Playing it early would miss the streak.
    if (date > today) return setLoad({ status: "early" });
    const rival = fromChallengeHash(window.location.hash);
    fetch(`/api/case/today?date=${date}`)
      .then(async (r) => {
        if (!r.ok) return setLoad({ status: "missing" });
        const data = (await r.json()) as PublicCase;
        let saved = loadPlayState(date);
        if (rival && rival.id !== saved.playId?.slice(0, 8)) {
          saved = { ...saved, rivals: [...saved.rivals.filter((r) => r.id !== rival.id), rival] };
          savePlayState(date, saved);
        }
        // Both are saved now, so keep them out of the address bar in case the player shares that.
        if (rival || window.location.search) window.history.replaceState(null, "", window.location.pathname);
        setPlay(saved);
        setLoad({ status: "ready", data });
        if (!localStorage.getItem("casefile:seen-help")) {
          setShowHelp(true);
          localStorage.setItem("casefile:seen-help", "1");
        }
      })
      .catch(() => setLoad({ status: "missing" }));
  }, [archiveDate]);

  const data = load.status === "ready" ? load.data : null;
  const actionsLeft = ACTIONS_PER_DAY - play.revealed.length;
  const finished = play.verdict !== null || play.pending !== null;
  const canChallenge =
    !!data?.hasContradictions && !finished && !accusing && play.revealed.length > 0 && play.misses < MAX_MISSES;

  // A challenge link opened in a tab already on this case only changes the hash, so load it properly.
  useEffect(() => {
    const onHash = () => fromChallengeHash(window.location.hash) && window.location.reload();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Do any leads sit out of sight behind the sticky bar?
  useEffect(() => {
    const check = () => {
      if (leadsRef.current && barRef.current)
        setLeadsHidden(leadsRef.current.getBoundingClientRect().bottom > barRef.current.getBoundingClientRect().top + 1);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [data, play, line, accusing]);

  const showLeads = () => {
    if (!leadsRef.current || !barRef.current) return;
    const leads = leadsRef.current.getBoundingClientRect();
    const toStart = leads.top - 16;
    const toEnd = leads.bottom - barRef.current.getBoundingClientRect().top + 16;
    // Stop at the heading first if the whole board doesn't fit.
    window.scrollBy({ top: toStart > 1 ? Math.min(toStart, toEnd) : toEnd, behavior: "smooth" });
  };

  // Works from the latest state, so a slow request can't overwrite a newer mark.
  const update = (change: (p: PlayState) => Partial<PlayState>) =>
    setPlay((prev) => {
      const next = { ...prev, ...change(prev) };
      if (data) savePlayState(data.date, next);
      return next;
    });

  const followLead = async (leadId: string) => {
    if (!data || finished || actionsLeft <= 0 || pendingLead) return;
    if (play.revealed.some((r) => r.leadId === leadId)) return;
    setPendingLead(leadId);
    setError("");
    try {
      const { result } = await post("/api/case/lead", { date: data.date, leadId });
      update((p) => ({ revealed: [...p.revealed, { leadId, result }] }));
      countPlay("started");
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
      const playId = play.playId ?? newPlayId();
      update(() => ({ playId })); // saved first, so a retry isn't counted twice
      const v = await post("/api/case/accuse", { date: data.date, suspectId: chosen, playId, leadsUsed: play.revealed.length });
      countPlay("finished");
      const before = loadStats();
      if (isDaily) recordResult(data.date, v.correct, play.revealed.length, addDays(data.date, -1));
      if (isDaily && !v.motives) recordVerdict(data.date, v, play.caught.length);
      const news = careerNews(before, loadStats());
      update(() => ({
        news,
        ...(v.motives ? { pending: { suspectId: chosen, motives: v.motives } } : { verdict: { suspectId: chosen, ...v } }),
      }));
      setAccusing(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("The accusation didn't go through. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const nameMotive = async (motive: string) => {
    if (!data || !play.pending) return;
    setSubmitting(true);
    setError("");
    try {
      const { suspectId } = play.pending;
      const v = await post("/api/case/accuse", { date: data.date, suspectId, playId: play.playId, leadsUsed: play.revealed.length, motive });
      const before = loadStats();
      if (isDaily) recordVerdict(data.date, v, play.caught.length);
      const news = careerNews(before, loadStats());
      update((p) => ({ pending: null, verdict: { suspectId, ...v }, news: [...p.news, ...news] }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("That didn't go through. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const challenge = async (leadId: string) => {
    if (!data || !line) return;
    setSubmitting(true);
    setError("");
    try {
      const claim = { suspectId: line.suspectId, line: line.text, leadId };
      const { caught } = await post("/api/case/challenge", { date: data.date, ...claim });
      update((p) => (caught ? { caught: [...p.caught, claim] } : { misses: p.misses + 1 }));
      const left = MAX_MISSES - play.misses - 1;
      setNote(
        caught
          ? "Caught in a lie! But liars aren't always guilty."
          : `That lead doesn't disprove it. ${left > 0 ? `${left} wrong guess left.` : "No more challenges."}`
      );
      setLine(null);
    } catch {
      setError("The challenge didn't go through. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const cycleMark = (id: string) =>
    update((p) => {
      const { [id]: mark, ...rest } = p.marks;
      if (mark === "cleared") return { marks: rest };
      return { marks: { ...rest, [id]: mark === "suspicious" ? "cleared" : "suspicious" } };
    });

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

  if (load.status === "early") {
    return (
      <Shell onHelp={() => setShowHelp(true)}>
        <div className="rounded-sm bg-paper p-8 text-center text-ink shadow-xl">
          <p className="font-type text-2xl">This case hasn&rsquo;t opened yet.</p>
          <p className="mt-2 text-ink-soft">
            It opens at midnight where you are. Use the same link then, or{" "}
            <Link href="/" className="underline underline-offset-4 hover:text-ink">play today&rsquo;s case</Link>.
          </p>
        </div>
      </Shell>
    );
  }

  if (load.status === "missing" || !data) {
    return (
      <Shell onHelp={() => setShowHelp(true)}>
        <div className="rounded-sm bg-paper p-8 text-center text-ink shadow-xl">
          <p className="font-type text-2xl">{archiveDate ? "That case isn't on file." : "No case on file today."}</p>
          <p className="mt-2 text-ink-soft">
            {archiveDate ? "" : "The detectives are off duty. "}
            <Link href="/archive" className="underline underline-offset-4 hover:text-ink">Browse cold cases</Link>
          </p>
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
          play={play}
          isDaily={isDaily}
          suspectName={suspectName}
        />
      )}
      {play.pending && (
        <MotivePanel
          suspect={suspectName[play.pending.suspectId]}
          motives={play.pending.motives}
          disabled={submitting}
          onPick={nameMotive}
        />
      )}

      {!play.verdict && play.rivals.length > 0 && (
        <p className="mb-10 rounded-sm border border-manila/40 px-4 py-3 text-sm text-paper/85">
          {rivalNames(play.rivals)} challenged you to this case. Close it to see how you compare.
        </p>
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

      {data.weekClueDates.length > 0 && <WeekClues dates={data.weekClueDates} />}

      {/* Suspects */}
      <section className="mt-8">
        <SectionHeading>
          {accusing ? "Who did it? Pick a suspect." : "The suspects"}
        </SectionHeading>
        {canChallenge && (
          <p className="-mt-1 mb-3 text-sm text-paper/60">Tap a line in a statement to challenge it with a lead you&rsquo;ve followed.</p>
        )}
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
              lies={(play.verdict?.contradictions ?? play.caught).filter((x) => x.suspectId === s.id).map((x) => x.line)}
              activeLine={line?.suspectId === s.id ? line.text : null}
              onLine={
                canChallenge
                  ? (text) => {
                      setNote("");
                      setLine({ suspectId: s.id, text });
                    }
                  : undefined
              }
            />
          ))}
        </div>
      </section>

      {/* Leads */}
      <section ref={leadsRef} className="mt-8">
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
        <div ref={barRef} className="sticky bottom-0 -mx-4 mt-8 border-t border-desk-line bg-desk/95 px-4 py-3 backdrop-blur">
          {leadsHidden && actionsLeft > 0 && !accusing && !line && (
            <div className="pointer-events-none absolute inset-x-0 bottom-full flex h-20 items-end justify-center bg-gradient-to-t from-desk to-transparent pb-3">
              <button
                onClick={showLeads}
                className="pointer-events-auto flex items-center gap-1.5 rounded-sm bg-manila px-3 py-2 text-sm font-medium text-ink shadow-lg hover:bg-manila-dark"
              >
                See all leads <ArrowDown className="h-4 w-4" />
              </button>
            </div>
          )}
          <Notebook suspects={data.suspects} marks={play.marks} onCycle={cycleMark} />
          {line ? (
            <div>
              <p className="text-sm text-paper/85">
                Which lead disproves <i>&ldquo;{line.text}&rdquo;</i>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {play.revealed.map((r) => (
                  <button
                    key={r.leadId}
                    onClick={() => challenge(r.leadId)}
                    disabled={submitting}
                    className="rounded-sm bg-manila px-3 py-2 text-left text-sm font-medium text-ink hover:bg-manila-dark disabled:opacity-50"
                  >
                    {data.leads.find((l) => l.id === r.leadId)?.label}
                  </button>
                ))}
                <button
                  onClick={() => setLine(null)}
                  className="rounded-sm border border-desk-line px-3 py-2 text-sm text-paper/80 hover:bg-desk-raised"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : accusing ? (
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
                setNote("");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              disabled={play.revealed.length === 0 || pendingLead !== null}
              className="flex w-full items-center justify-center gap-2 rounded-sm bg-stamp px-4 py-3 font-medium text-paper transition-colors hover:bg-stamp-dark disabled:bg-desk-raised disabled:text-paper/40"
            >
              <Gavel className="h-4 w-4" />
              {play.revealed.length === 0 ? "Follow a lead before you accuse" : "Make your accusation"}
            </button>
          )}
          <p className="mt-2 text-center text-xs text-paper/60" role="status">
            {note
              ? note
              : accusing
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

function rivalNames(rivals: PlayState["rivals"]): string {
  const [first, ...others] = rivals.map((r) => r.name || "A friend");
  if (others.length === 0) return first;
  return others.length === 1 ? `${first} and ${others[0].replace(/^A /, "a ")}` : `${first} and ${others.length} others`;
}

function Shell({ children, onHelp, number }: { children: React.ReactNode; onHelp: () => void; number?: number }) {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-6">
      <header className="flex items-center justify-between py-5">
        <div className="flex items-baseline gap-3">
          <Link href="/" className="font-type text-2xl tracking-wide text-paper">CASE FILE</Link>
          {number !== undefined && (
            <span className="font-mono text-xs text-manila">No. {String(number).padStart(3, "0")}</span>
          )}
        </div>
        <div className="flex">
          <Link
            href="/career"
            className="rounded-full p-2 text-paper/60 transition-colors hover:bg-desk-raised hover:text-paper"
            aria-label="Your career"
          >
            <BadgeCheck className="h-5 w-5" />
          </Link>
          <Link
            href="/archive"
            className="rounded-full p-2 text-paper/60 transition-colors hover:bg-desk-raised hover:text-paper"
            aria-label="Cold cases"
          >
            <Archive className="h-5 w-5" />
          </Link>
          <button
            onClick={onHelp}
            className="rounded-full p-2 text-paper/60 transition-colors hover:bg-desk-raised hover:text-paper"
            aria-label="How to play"
          >
            <HelpCircle className="h-5 w-5" />
          </button>
        </div>
      </header>
      {children}
    </main>
  );
}

function SectionHeading({ children, className = "mb-3" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`font-mono text-xs uppercase tracking-[0.15em] text-manila ${className}`}>{children}</h2>;
}

const MARKS: Record<Mark | "unsure", { text: string; style: string }> = {
  unsure: { text: "unsure", style: "border-desk-line text-paper/70" },
  suspicious: { text: "suspicious", style: "border-stamp bg-stamp text-paper" },
  cleared: { text: "cleared", style: "border-solved bg-solved/30 text-paper/70 line-through" },
};

/** Lives in the sticky bar so marks stay in reach while scrolling. */
function Notebook({
  suspects,
  marks,
  onCycle,
}: {
  suspects: PublicCase["suspects"];
  marks: PlayState["marks"];
  onCycle: (id: string) => void;
}) {
  return (
    <div className="mb-3 flex items-center gap-2">
      {suspects.map((s) => {
        const { text, style } = MARKS[marks[s.id] ?? "unsure"];
        return (
          <button
            key={s.id}
            onClick={() => onCycle(s.id)}
            aria-label={`${s.name}: ${text}. Tap to change.`}
            className={`min-w-0 flex-1 rounded-sm border px-2 py-1.5 text-sm transition-colors ${style}`}
          >
            <span className="block truncate">{s.name.split(" ").pop()}</span>
            <span className="block text-[11px] opacity-80">{text}</span>
          </button>
        );
      })}
    </div>
  );
}

function ActionPips({ left, used }: { left: number; used: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`${left} leads left`}>
      {Array.from({ length: ACTIONS_PER_DAY }, (_, i) => (
        <span
          key={i}
          className={`h-2.5 w-2.5 rounded-full border ${
            i < used ? "border-paper/30 bg-transparent" : i < used + left ? "border-manila bg-manila" : "border-paper/20"
          }`}
        />
      ))}
    </div>
  );
}
