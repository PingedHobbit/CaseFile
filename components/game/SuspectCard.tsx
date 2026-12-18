"use client";

import type { Suspect } from "@/lib/case-schema";

interface Props {
  suspect: Suspect;
  selectable: boolean;
  selected: boolean;
  outcome: "culprit" | "wrong" | "cleared" | null;
  onSelect: () => void;
}

export function SuspectCard({ suspect, selectable, selected, outcome, onSelect }: Props) {
  const ring = selected
    ? "ring-4 ring-stamp"
    : selectable
      ? "ring-2 ring-transparent hover:ring-stamp/50 cursor-pointer"
      : "";

  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-type text-lg leading-tight">{suspect.name}</p>
          <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">{suspect.role}</p>
        </div>
        {outcome === "culprit" && <span className="stamp -rotate-6 font-mono text-[10px] text-stamp">Guilty</span>}
        {outcome === "wrong" && <span className="stamp rotate-3 font-mono text-[10px] text-ink-faint">Accused</span>}
      </div>
      <p className="mt-3 text-sm leading-6 text-ink-soft">{suspect.description}</p>
      <blockquote className="mt-3 border-l-2 border-manila-dark pl-3 text-sm italic leading-6 text-ink">
        &ldquo;{suspect.statement}&rdquo;
      </blockquote>
    </>
  );

  const base = `h-full w-full rounded-sm bg-paper p-4 text-left text-ink shadow-lg transition ${ring} ${
    outcome === "cleared" ? "opacity-60" : ""
  }`;

  return selectable ? (
    <button type="button" onClick={onSelect} aria-pressed={selected} className={base}>
      {body}
    </button>
  ) : (
    <div className={base}>{body}</div>
  );
}
