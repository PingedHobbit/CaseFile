"use client";

import { useState } from "react";
import { Check, Swords } from "lucide-react";
import { rating, type PublicCase } from "@/lib/case-schema";
import { compareScores, MAX_NAME, toChallengeHash, type Score } from "@/lib/challenge";
import { shareText } from "@/lib/share";
import { loadName, newPlayId, saveName, type PlayState, type Verdict } from "@/lib/storage";

/** Results against friends, and a link to challenge another. Shown once the case is closed. */
export function ChallengePanel({ data, verdict, play }: { data: PublicCase; verdict: Verdict; play: PlayState }) {
  const [name, setName] = useState(loadName);
  const [copied, setCopied] = useState(false);

  const mine: Score = {
    id: (play.playId ?? newPlayId()).slice(0, 8),
    name: name.trim(),
    correct: verdict.correct,
    leads: play.revealed.length,
    motiveCorrect: verdict.motiveCorrect ?? null,
    lies: play.caught.length,
  };

  const send = async () => {
    const url = `${window.location.origin}/case/${data.date}${toChallengeHash(mine)}`;
    const text = `🗂️ Case File No. ${String(data.number).padStart(3, "0")}: ${data.title}\nI've closed this one. Think you can do better?\n${url}`;
    if ((await shareText(text)) === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="mt-5 border-t border-paper-line pt-4">
      {play.rivals.length > 0 && (
        <>
          <h3 className="font-mono text-xs uppercase tracking-wider text-ink-faint">You and your friends</h3>
          <ul className="mb-5 mt-2 divide-y divide-paper-line">
            <ScoreRow score={mine} name="You" />
            {play.rivals.map((r) => (
              <ScoreRow key={r.id} score={r} name={r.name || "A friend"} outcome={outcome(mine, r)} />
            ))}
          </ul>
        </>
      )}
      <label htmlFor="challenge-name" className="text-sm text-ink-soft">
        {play.rivals.length > 0
          ? "Send your result back, or challenge someone else. They see it once they've finished."
          : "Challenge a friend to this case. They see your result once they've finished."}
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          id="challenge-name"
          value={name}
          maxLength={MAX_NAME}
          placeholder="Your name (optional)"
          autoComplete="given-name"
          onChange={(e) => {
            setName(e.target.value);
            saveName(e.target.value);
          }}
          className="min-w-0 flex-1 basis-44 rounded-sm border border-paper-line bg-transparent px-3 py-2 text-base placeholder:text-ink-faint"
        />
        <button
          onClick={send}
          className="flex items-center gap-2 rounded-sm border border-ink px-4 py-2 text-sm font-medium transition-colors hover:bg-paper-dim"
        >
          {copied ? <Check className="h-4 w-4" /> : <Swords className="h-4 w-4" />}
          {copied ? "Link copied" : "Challenge a friend"}
        </button>
      </div>
    </div>
  );
}

function outcome(mine: Score, theirs: Score): string {
  if (!mine.correct && !theirs.correct) return "Neither of you solved it";
  const diff = compareScores(mine, theirs);
  return diff > 0 ? "You win" : diff < 0 ? "They win" : "A draw";
}

function ScoreRow({ score, name, outcome }: { score: Score; name: string; outcome?: string }) {
  const details = [
    `${score.leads} ${score.leads === 1 ? "lead" : "leads"}`,
    score.motiveCorrect === null ? "" : score.motiveCorrect ? "right motive" : "wrong motive",
    score.lies > 0 ? `${score.lies} ${score.lies === 1 ? "lie" : "lies"} caught` : "",
  ];
  return (
    <li className="flex items-baseline gap-3 py-2 text-sm">
      <span className="min-w-0 flex-1">
        <span className="font-medium">{name}</span>
        <span className="block text-ink-soft">
          {rating(score.correct, score.leads, score.motiveCorrect)} · {details.filter(Boolean).join(" · ")}
        </span>
      </span>
      {outcome && <span className="shrink-0 font-medium">{outcome}</span>}
    </li>
  );
}
