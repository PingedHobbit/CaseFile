"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, ClipboardPaste, Loader2, Plus, Sparkles, Trash2, TriangleAlert } from "lucide-react";
import { emptyCase, importCase, LEAD_KINDS, MAX_LEADS, MAX_LIES, statementLines, validateCase, type CaseData, type Contradiction, type Lead, type Suspect } from "@/lib/case-schema";
import { getCaseNumber, isSunday } from "@/lib/utils";
import type { SolvabilityCheck } from "@/lib/ai";

const THEME_IDEAS = ["Village fête", "Art heist", "Ski lodge", "Ocean liner", "Country house", "Theatre opening night", "Antiques auction", "Night train", "Seaside hotel", "University library"];

export function CaseEditor({ date }: { date: string }) {
  const router = useRouter();
  const [c, setC] = useState<CaseData | null>(null);
  const [exists, setExists] = useState(false);
  const [published, setPublished] = useState(false);
  const [busy, setBusy] = useState<"" | "draft" | "check" | "save">("");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [aiTheme, setAiTheme] = useState("");
  const [aiNotes, setAiNotes] = useState("");
  const [pasted, setPasted] = useState("");
  const [check, setCheck] = useState<SolvabilityCheck | null>(null);

  useEffect(() => {
    fetch(`/api/admin/cases?date=${date}`).then(async (r) => {
      if (r.status === 401) return router.push("/admin/login");
      if (r.ok) {
        const row = await r.json();
        setC(row.data);
        setPublished(row.isPublished);
        setExists(true);
      } else {
        setC(emptyCase());
      }
    });
  }, [date, router]);

  const problems = useMemo(() => (c ? validateCase(c) : []), [c]);

  if (!c) {
    return (
      <div className="flex justify-center py-24 text-paper/60">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const set = (patch: Partial<CaseData>) => {
    setC({ ...c, ...patch });
    setCheck(null);
  };
  const setSuspect = (i: number, patch: Partial<Suspect>) => {
    const suspects = c.suspects.map((s, j) => (j === i ? { ...s, ...patch } : s));
    const culpritId = patch.id !== undefined && c.culpritId === c.suspects[i].id ? patch.id : c.culpritId;
    // Follow renames and small edits to a statement, so its contradictions stay attached.
    const before = statementLines(c.suspects[i].statement);
    const after = statementLines(suspects[i].statement);
    const contradictions = c.contradictions.map((x) =>
      x.suspectId !== c.suspects[i].id
        ? x
        : {
            ...x,
            suspectId: suspects[i].id,
            line: before.length === after.length ? after[before.indexOf(x.line)] ?? x.line : x.line,
          }
    );
    set({ suspects, culpritId, contradictions });
  };
  const setLead = (i: number, patch: Partial<Lead>) => {
    const leads = c.leads.map((l, j) => (j === i ? { ...l, ...patch } : l));
    const keyLeadIds =
      patch.id !== undefined ? c.keyLeadIds.map((k) => (k === c.leads[i].id ? patch.id! : k)) : c.keyLeadIds;
    const contradictions = c.contradictions.map((x) =>
      x.leadId === c.leads[i].id ? { ...x, leadId: leads[i].id } : x
    );
    set({ leads, keyLeadIds, contradictions });
  };
  const setLie = (i: number, patch: Partial<Contradiction>) =>
    set({ contradictions: c.contradictions.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const allLines = c.suspects.flatMap((s) =>
    statementLines(s.statement).map((line) => ({ suspectId: s.id, line, name: s.name || s.id }))
  );
  const toggleKey = (id: string) =>
    set({ keyLeadIds: c.keyLeadIds.includes(id) ? c.keyLeadIds.filter((k) => k !== id) : [...c.keyLeadIds, id] });

  const draft = async () => {
    if (exists || c.title) {
      if (!confirm("Replace everything in the editor with a new AI draft?")) return;
    }
    setBusy("draft");
    setMessage(null);
    try {
      const r = await fetch("/api/admin/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, theme: aiTheme, notes: aiNotes }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error);
      setC(body.data);
      setCheck(null);
      setMessage({ tone: "ok", text: "Draft ready. Read it through, run the fairness check, then save." });
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Drafting failed." });
    } finally {
      setBusy("");
    }
  };

  const fillFromPaste = () => {
    setMessage(null);
    try {
      const { date: pastedDate, data } = importCase(pasted);
      const warnings = [
        pastedDate && pastedDate !== date && `This case is dated ${pastedDate}, but you're editing ${date}.`,
        (exists || c.title) && "This replaces everything in the editor.",
      ].filter(Boolean);
      if (warnings.length && !confirm(`${warnings.join("\n")}\nCarry on?`)) return;
      setC(data);
      setCheck(null);
      setPasted("");
      setMessage({ tone: "ok", text: "Case filled in. Read it through, run the fairness check, then save." });
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Couldn't read that case." });
    }
  };

  const runCheck = async () => {
    setBusy("check");
    setMessage(null);
    try {
      const r = await fetch("/api/admin/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: c }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error);
      setCheck(body);
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Check failed." });
    } finally {
      setBusy("");
    }
  };

  const save = async (publish: boolean) => {
    setBusy("save");
    setMessage(null);
    try {
      const r = await fetch("/api/admin/cases", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, data: c, isPublished: publish }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.problems?.join(" ") ?? body.error);
      setExists(true);
      setPublished(publish);
      setMessage({ tone: "ok", text: publish ? "Published. Players will see it on that date." : "Saved as a draft." });
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Save failed." });
    } finally {
      setBusy("");
    }
  };

  const remove = async () => {
    if (!confirm(`Delete the case for ${date}? This can't be undone.`)) return;
    await fetch(`/api/admin/cases?date=${date}`, { method: "DELETE" });
    router.push("/admin");
  };

  const prettyDate = new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <main className="mx-auto max-w-4xl px-4 pb-32 pt-6">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-paper/60 hover:text-paper">
        <ArrowLeft className="h-4 w-4" /> All cases
      </Link>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-type text-3xl">
          Case #{getCaseNumber(date)} <span className="text-paper/50">· {prettyDate}</span>
        </h1>
        <span className={`rounded-sm px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${published ? "bg-solved text-paper" : "bg-manila text-ink"}`}>
          {exists ? (published ? "Published" : "Draft") : "New"}
        </span>
      </div>

      {/* AI drafting */}
      <section className="mt-6 rounded-sm border border-manila/40 bg-desk-raised p-4">
        <p className="flex items-center gap-2 font-medium text-manila">
          <Sparkles className="h-4 w-4" /> Draft with AI
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
          <input
            list="theme-ideas"
            value={aiTheme}
            onChange={(e) => setAiTheme(e.target.value)}
            placeholder="Theme, e.g. Ski lodge"
            className={darkInput}
          />
          <datalist id="theme-ideas">{THEME_IDEAS.map((t) => <option key={t} value={t} />)}</datalist>
          <input value={aiNotes} onChange={(e) => setAiNotes(e.target.value)} placeholder="Notes (optional), e.g. set in 1920s Paris, stolen violin" className={darkInput} />
          <button onClick={draft} disabled={!!busy} className="flex items-center justify-center gap-2 rounded-sm bg-manila px-4 py-2 font-medium text-ink hover:bg-manila-dark disabled:opacity-50">
            {busy === "draft" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {busy === "draft" ? "Writing… (up to a minute)" : "Draft case"}
          </button>
        </div>
      </section>

      {/* Paste a case */}
      <section className="mt-3 rounded-sm border border-desk-line bg-desk-raised p-4">
        <label htmlFor="paste-case" className="flex items-center gap-2 font-medium text-manila">
          <ClipboardPaste className="h-4 w-4" /> Paste a case
        </label>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <textarea
            id="paste-case"
            rows={3}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder="One case as JSON, written elsewhere"
            className={`${darkInput} font-mono text-xs`}
          />
          <button onClick={fillFromPaste} disabled={!!busy || !pasted.trim()} className="rounded-sm bg-manila px-4 py-2 font-medium text-ink hover:bg-manila-dark disabled:opacity-50">
            Fill in the editor
          </button>
        </div>
      </section>

      {/* Story */}
      <Card title="The case">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title"><input value={c.title} onChange={(e) => set({ title: e.target.value })} className={input} /></Field>
          <Field label="Theme tag"><input value={c.theme} onChange={(e) => set({ theme: e.target.value })} className={input} /></Field>
        </div>
        <Field label="Setting (place and time)"><input value={c.setting} onChange={(e) => set({ setting: e.target.value })} className={input} /></Field>
        <Field label="Briefing"><textarea rows={4} value={c.briefing} onChange={(e) => set({ briefing: e.target.value })} className={input} /></Field>
      </Card>

      {/* Suspects */}
      <Card title="Suspects">
        <div className="grid gap-4 lg:grid-cols-3">
          {c.suspects.map((s, i) => (
            <div key={i} className={`space-y-2 rounded-sm border p-3 ${c.culpritId === s.id ? "border-stamp" : "border-paper-line"}`}>
              <div className="grid grid-cols-[1fr_5rem] gap-2">
                <Field label="Name"><input value={s.name} onChange={(e) => setSuspect(i, { name: e.target.value })} className={input} /></Field>
                <Field label="Id"><input value={s.id} onChange={(e) => setSuspect(i, { id: e.target.value })} className={`${input} font-mono text-xs`} /></Field>
              </div>
              <Field label="Role"><input value={s.role} onChange={(e) => setSuspect(i, { role: e.target.value })} className={input} /></Field>
              <Field label="Description"><textarea rows={3} value={s.description} onChange={(e) => setSuspect(i, { description: e.target.value })} className={input} /></Field>
              <Field label="Statement"><textarea rows={3} value={s.statement} onChange={(e) => setSuspect(i, { statement: e.target.value })} className={input} /></Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" name="culprit" checked={c.culpritId === s.id} onChange={() => set({ culpritId: s.id })} className="accent-stamp" />
                <span className={c.culpritId === s.id ? "font-medium text-stamp" : "text-ink-soft"}>Culprit</span>
              </label>
            </div>
          ))}
        </div>
      </Card>

      {/* Leads */}
      <Card title={`Leads (${c.leads.length})`} hint="Tick the key leads: the 2-3 that together prove the culprit.">
        <div className="space-y-3">
          {c.leads.map((l, i) => (
            <div key={i} className={`grid gap-2 rounded-sm border p-3 sm:grid-cols-[7rem_1fr_6rem_auto] ${c.keyLeadIds.includes(l.id) ? "border-stamp bg-stamp/5" : "border-paper-line"}`}>
              <select value={l.kind} onChange={(e) => setLead(i, { kind: e.target.value as Lead["kind"] })} className={input}>
                {LEAD_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
              <input value={l.label} onChange={(e) => setLead(i, { label: e.target.value })} placeholder="Label shown on the board" className={input} />
              <input value={l.id} onChange={(e) => setLead(i, { id: e.target.value })} className={`${input} font-mono text-xs`} aria-label="Lead id" />
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-sm text-ink-soft">
                  <input type="checkbox" checked={c.keyLeadIds.includes(l.id)} onChange={() => toggleKey(l.id)} className="accent-stamp" /> Key
                </label>
                <button onClick={() => set({ leads: c.leads.filter((_, j) => j !== i), keyLeadIds: c.keyLeadIds.filter((k) => k !== l.id), contradictions: c.contradictions.filter((x) => x.leadId !== l.id) })} className="text-ink-faint hover:text-stamp" aria-label="Remove lead">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea rows={2} value={l.result} onChange={(e) => setLead(i, { result: e.target.value })} placeholder="What the player learns" className={`${input} sm:col-span-4`} />
            </div>
          ))}
          {c.leads.length < MAX_LEADS && (
            <button
              onClick={() => set({ leads: [...c.leads, { id: `lead${c.leads.length + 1}`, kind: "examine", label: "", result: "" }] })}
              className="flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
            >
              <Plus className="h-4 w-4" /> Add lead
            </button>
          )}
        </div>
      </Card>

      {/* Contradictions */}
      <Card title="Lies" hint="Statement lines a lead disproves. Give an innocent suspect a harmless one too, so a lie isn't proof of guilt.">
        {c.contradictions.map((x, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[3fr_2fr_auto]">
            <select
              aria-label="Statement line"
              value={allLines.findIndex((l) => l.suspectId === x.suspectId && l.line === x.line)}
              onChange={(e) => {
                const { suspectId, line } = allLines[Number(e.target.value)];
                setLie(i, { suspectId, line });
              }}
              className={input}
            >
              <option value={-1} disabled>Choose a statement line</option>
              {allLines.map((l, n) => <option key={n} value={n}>{l.name}: {l.line}</option>)}
            </select>
            <select aria-label="Lead that disproves it" value={x.leadId} onChange={(e) => setLie(i, { leadId: e.target.value })} className={input}>
              <option value="" disabled>Choose the lead that disproves it</option>
              {c.leads.map((l, n) => <option key={n} value={l.id}>{l.label || l.id}</option>)}
            </select>
            <button onClick={() => set({ contradictions: c.contradictions.filter((_, j) => j !== i) })} className="text-ink-faint hover:text-stamp" aria-label="Remove lie">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {c.contradictions.length < MAX_LIES && (
          <button
            onClick={() => set({ contradictions: [...c.contradictions, { suspectId: "", line: "", leadId: "" }] })}
            className="flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
          >
            <Plus className="h-4 w-4" /> Add lie
          </button>
        )}
      </Card>

      {/* Solution */}
      <Card title="Solution">
        <Field label="Motive"><input value={c.motive} onChange={(e) => set({ motive: e.target.value })} className={input} /></Field>
        {[0, 1].map((i) => (
          <Field key={i} label={`Decoy motive ${i + 1}`}>
            <input
              value={c.decoyMotives[i] ?? ""}
              onChange={(e) => set({ decoyMotives: [0, 1].map((j) => (j === i ? e.target.value : c.decoyMotives[j] ?? "")) })}
              className={input}
            />
          </Field>
        ))}
        <Field label="How it fits (shown after the accusation)"><textarea rows={4} value={c.solution} onChange={(e) => set({ solution: e.target.value })} className={input} /></Field>
      </Card>

      {!isSunday(date) && (
        <Card title="Loose thread" hint="Optional. Shown once this case is closed, and again on Sunday to help with that case. Write Sunday's case first and AI drafts will add one for you.">
          <Field label="Clue to Sunday's case"><textarea rows={2} value={c.weeklyClue} onChange={(e) => set({ weeklyClue: e.target.value })} className={input} /></Field>
        </Card>
      )}

      {/* Checks */}
      <Card title="Before you publish">
        {problems.length ? (
          <ul className="space-y-1 text-sm text-stamp">
            {problems.map((p) => <li key={p} className="flex gap-2"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {p}</li>)}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-sm text-solved"><CheckCircle2 className="h-4 w-4" /> The case follows the game rules.</p>
        )}
        <div className="mt-4 border-t border-paper-line pt-4">
          <button onClick={runCheck} disabled={!!busy || problems.length > 0} className="flex items-center gap-2 rounded-sm border border-ink px-3 py-2 text-sm font-medium hover:bg-paper-dim disabled:opacity-40">
            {busy === "check" && <Loader2 className="h-4 w-4 animate-spin" />} Run fairness check
          </button>
          <p className="mt-1 text-xs text-ink-faint">The AI plays the case using only the key leads and says whom it would accuse.</p>
          {check && (
            <div className={`mt-3 rounded-sm p-3 text-sm ${check.matches && check.certain ? "bg-solved/10 text-solved" : "bg-stamp/10 text-stamp-dark"}`}>
              <p className="font-medium">
                {check.matches && check.certain
                  ? "Fair: it named the right culprit with certainty."
                  : check.matches
                    ? "Shaky: it guessed right but wasn't certain. Strengthen the key leads."
                    : `Unfair: it accused ${c.suspects.find((s) => s.id === check.suspectId)?.name ?? check.suspectId}.`}
              </p>
              <p className="mt-1 text-ink-soft">{check.reasoning}</p>
            </div>
          )}
        </div>
      </Card>

      {/* Action bar */}
      <div className="fixed inset-x-0 bottom-0 border-t border-desk-line bg-desk/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-3 px-4 py-3">
          {message && <p className={`text-sm ${message.tone === "ok" ? "text-manila" : "text-stamp"} mr-auto`}>{message.text}</p>}
          {exists && (
            <button onClick={remove} className="text-sm text-paper/50 hover:text-stamp">Delete</button>
          )}
          <button onClick={() => save(false)} disabled={!!busy} className="ml-auto rounded-sm border border-desk-line px-4 py-2 text-sm hover:bg-desk-raised disabled:opacity-50">
            {published ? "Unpublish & save" : "Save draft"}
          </button>
          <button onClick={() => save(true)} disabled={!!busy || problems.length > 0} className="flex items-center gap-2 rounded-sm bg-stamp px-4 py-2 text-sm font-medium text-paper hover:bg-stamp-dark disabled:opacity-40">
            {busy === "save" && <Loader2 className="h-4 w-4 animate-spin" />} {published ? "Save & keep published" : "Publish"}
          </button>
        </div>
      </div>
    </main>
  );
}

const input = "w-full rounded-sm border border-paper-line bg-white/60 px-2.5 py-1.5 text-sm text-ink outline-none focus:border-ink";
const darkInput = "w-full rounded-sm border border-desk-line bg-desk px-3 py-2 text-sm text-paper outline-none placeholder:text-paper/35 focus:border-manila";

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-sm bg-paper p-4 text-ink shadow-lg sm:p-5">
      <h2 className="font-type text-xl">{title}</h2>
      {hint && <p className="text-sm text-ink-faint">{hint}</p>}
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-ink-faint">{label}</span>
      {children}
    </label>
  );
}
