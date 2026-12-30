"use client";

import { motion } from "framer-motion";
import { ACTIONS_PER_DAY } from "@/lib/case-schema";
import { X } from "lucide-react";

export function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 16, opacity: 0 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-title"
        className="w-full max-w-md rounded-sm bg-paper p-6 text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <h2 id="how-title" className="font-type text-2xl">How to play</h2>
          <CloseButton onClick={onClose} />
        </div>
        <ol className="mt-4 space-y-3 text-[15px] leading-6 text-ink-soft">
          <li><b className="text-ink">Read the briefing.</b> A new small mystery every day, with three suspects.</li>
          <li><b className="text-ink">Follow up to {ACTIONS_PER_DAY} leads.</b> Question people, examine evidence and visit places. Choose carefully: you can&rsquo;t follow them all.</li>
          <li><b className="text-ink">Catch them lying.</b> Tap a line in a statement and match it to the lead that disproves it. Two wrong guesses and you&rsquo;re done. Innocent people lie too.</li>
          <li><b className="text-ink">Make one accusation.</b> Get it right and you&rsquo;ll be asked why they did it. Fewer leads earn a better rating; the wrong motive lowers it.</li>
          <li><b className="text-ink">Follow the week.</b> Some cases leave a loose thread that helps with Sunday&rsquo;s mystery.</li>
        </ol>
        <p className="mt-4 font-mono text-xs text-ink-faint">Mastermind · Sharp-eyed · Solid work · Case closed</p>
        <p className="mt-2 text-xs text-ink-faint">We count visits to see how the game is doing. The counts are anonymous and never shared.</p>
        <button onClick={onClose} className="mt-6 w-full rounded-sm bg-ink py-3 font-medium text-paper hover:bg-ink-soft">
          Open today&rsquo;s case
        </button>
      </motion.div>
    </motion.div>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="rounded-full p-1.5 text-ink-faint hover:bg-paper-dim hover:text-ink" aria-label="Close">
      <X className="h-5 w-5" />
    </button>
  );
}
