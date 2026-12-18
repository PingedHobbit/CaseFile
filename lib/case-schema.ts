import { z } from "zod";

// ── Shape of one daily case ────────────────────────────────────────────────
// Kept free of min/max constraints so the same schema can be sent to the AI
// as a structured-output format. The game rules are enforced in validateCase.

export const LEAD_KINDS = ["question", "examine", "visit"] as const;
export type LeadKind = (typeof LEAD_KINDS)[number];

export const SuspectSchema = z.object({
  id: z.string().describe("Short slug, e.g. 'pike'"),
  name: z.string(),
  role: z.string().describe("Who they are in one short phrase, e.g. 'Rival baker'"),
  description: z.string().describe("One or two sentences: appearance and manner. May hold a visual clue."),
  statement: z.string().describe("What they claim, in their own words, usually an alibi"),
});

export const LeadSchema = z.object({
  id: z.string().describe("Short slug, e.g. 'tombola'"),
  kind: z.enum(LEAD_KINDS),
  label: z.string().describe("The action as shown on the board, e.g. 'Visit the tombola stall'. Must not hint at what it reveals."),
  result: z.string().describe("What the player learns, 1-3 sentences. Never names the culprit outright."),
});

export const CaseSchema = z.object({
  title: z.string().describe("Evocative case title, e.g. 'The Vanishing Victoria Sponge'"),
  theme: z.string().describe("Short setting tag, e.g. 'Village fête', 'Art heist', 'Ski lodge'"),
  setting: z.string().describe("Place and time in one line, e.g. 'Little Hadley, August 1952'"),
  briefing: z.string().describe("What happened, 3-5 sentences, as a detective's case summary"),
  suspects: z.array(SuspectSchema),
  leads: z.array(LeadSchema),
  culpritId: z.string(),
  motive: z.string().describe("Why the culprit did it, one sentence"),
  solution: z.string().describe("The chain of reasoning that proves the culprit, referencing the key leads, 3-5 sentences"),
  keyLeadIds: z.array(z.string()).describe("The 2-3 lead ids that together prove the culprit"),
});

export type Suspect = z.infer<typeof SuspectSchema>;
export type Lead = z.infer<typeof LeadSchema>;
export type CaseData = z.infer<typeof CaseSchema>;

// ── Game rules ─────────────────────────────────────────────────────────────
export const SUSPECT_COUNT = 3;
export const MIN_LEADS = 8;
export const MAX_LEADS = 10;
export const ACTIONS_PER_DAY = 4;

/** Returns a list of problems; empty means the case is playable. */
export function validateCase(c: CaseData): string[] {
  const errors: string[] = [];
  if (!c.title.trim()) errors.push("Title is empty.");
  if (!c.briefing.trim()) errors.push("Briefing is empty.");
  if (c.suspects.length !== SUSPECT_COUNT) errors.push(`Needs exactly ${SUSPECT_COUNT} suspects (has ${c.suspects.length}).`);
  if (c.leads.length < MIN_LEADS || c.leads.length > MAX_LEADS)
    errors.push(`Needs ${MIN_LEADS}-${MAX_LEADS} leads (has ${c.leads.length}).`);

  const suspectIds = c.suspects.map((s) => s.id);
  const leadIds = c.leads.map((l) => l.id);
  if (new Set(suspectIds).size !== suspectIds.length) errors.push("Suspect ids must be unique.");
  if (new Set(leadIds).size !== leadIds.length) errors.push("Lead ids must be unique.");
  if (suspectIds.some((id) => !id.trim()) || leadIds.some((id) => !id.trim())) errors.push("Every suspect and lead needs an id.");
  if (!suspectIds.includes(c.culpritId)) errors.push("Culprit must be one of the suspects.");

  if (c.keyLeadIds.length < 1 || c.keyLeadIds.length > ACTIONS_PER_DAY - 1)
    errors.push(`Mark 1-${ACTIONS_PER_DAY - 1} key leads so the case is solvable with actions to spare.`);
  for (const k of c.keyLeadIds) if (!leadIds.includes(k)) errors.push(`Key lead "${k}" does not exist.`);

  for (const l of c.leads) {
    if (!l.label.trim() || !l.result.trim()) errors.push(`Lead "${l.id}" needs a label and a result.`);
  }
  return errors;
}

export function parseCaseData(json: string): CaseData {
  return CaseSchema.parse(JSON.parse(json));
}

// ── What the player is allowed to see before accusing ──────────────────────
export interface PublicCase {
  date: string;
  number: number;
  title: string;
  theme: string;
  setting: string;
  briefing: string;
  suspects: Suspect[];
  leads: { id: string; kind: LeadKind; label: string }[];
}

export function toPublicCase(c: CaseData, date: string, number: number): PublicCase {
  return {
    date,
    number,
    title: c.title,
    theme: c.theme,
    setting: c.setting,
    briefing: c.briefing,
    suspects: c.suspects,
    leads: c.leads.map(({ id, kind, label }) => ({ id, kind, label })),
  };
}

export function emptyCase(): CaseData {
  return {
    title: "",
    theme: "",
    setting: "",
    briefing: "",
    suspects: Array.from({ length: SUSPECT_COUNT }, (_, i) => ({
      id: `suspect${i + 1}`,
      name: "",
      role: "",
      description: "",
      statement: "",
    })),
    leads: Array.from({ length: 9 }, (_, i) => ({
      id: `lead${i + 1}`,
      kind: LEAD_KINDS[i % 3],
      label: "",
      result: "",
    })),
    culpritId: "suspect1",
    motive: "",
    solution: "",
    keyLeadIds: [],
  };
}
