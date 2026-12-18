"use client";

import { motion } from "framer-motion";
import { Loader2, MapPin, MessageSquare, Search, KeyRound } from "lucide-react";
import type { LeadKind, PublicCase } from "@/lib/case-schema";
import type { RevealedLead } from "@/lib/storage";

const KIND_META: Record<LeadKind, { label: string; Icon: typeof Search }> = {
  question: { label: "Question", Icon: MessageSquare },
  examine: { label: "Examine", Icon: Search },
  visit: { label: "Visit", Icon: MapPin },
};

interface Props {
  leads: PublicCase["leads"];
  revealed: RevealedLead[];
  pendingLead: string | null;
  disabled: boolean;
  keyLeadIds: string[];
  onFollow: (leadId: string) => void;
}

export function LeadBoard({ leads, revealed, pendingLead, disabled, keyLeadIds, onFollow }: Props) {
  const results = new Map(revealed.map((r, i) => [r.leadId, { ...r, order: i + 1 }]));
  const kinds: LeadKind[] = ["question", "examine", "visit"];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {kinds.map((kind) => {
        const { label, Icon } = KIND_META[kind];
        const group = leads.filter((l) => l.kind === kind);
        if (group.length === 0) return null;
        return (
          <div key={kind}>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-paper/60">
              <Icon className="h-3.5 w-3.5" /> {label}
            </p>
            <ul className="space-y-2">
              {group.map((lead) => {
                const found = results.get(lead.id);
                const isKey = keyLeadIds.includes(lead.id);
                const pending = pendingLead === lead.id;
                return (
                  <li key={lead.id}>
                    {found ? (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-sm bg-paper p-3 text-ink shadow-md"
                      >
                        <p className="flex items-start justify-between gap-2 text-sm font-medium">
                          <span>{lead.label}</span>
                          <span className="font-mono text-[10px] text-ink-faint">#{found.order}</span>
                        </p>
                        <p className="mt-1.5 text-sm leading-6 text-ink-soft">{found.result}</p>
                        {isKey && <KeyTag />}
                      </motion.div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onFollow(lead.id)}
                        disabled={disabled || pending}
                        className="flex w-full items-center justify-between gap-2 rounded-sm border border-dashed border-paper/25 px-3 py-2.5 text-left text-sm text-paper/85 transition-colors hover:border-manila hover:bg-desk-raised disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-paper/25 disabled:hover:bg-transparent"
                      >
                        <span>{lead.label}</span>
                        {pending && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
                        {isKey && !pending && <KeyRound className="h-3.5 w-3.5 shrink-0 text-manila" aria-label="Key lead" />}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function KeyTag() {
  return (
    <p className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-stamp">
      <KeyRound className="h-3 w-3" /> Key evidence
    </p>
  );
}
