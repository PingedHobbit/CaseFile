import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { ACTIONS_PER_DAY, CaseSchema, DECOY_MOTIVES, type CaseData } from "@/lib/case-schema";

// AI provider: Abacus.AI ChatLLM through its RouteLLM API, which is
// OpenAI-compatible. Everything provider-specific lives in this file.
const BASE_URL = process.env.CHATLLM_BASE_URL || "https://routellm.abacus.ai/v1";
const MODEL = process.env.CHATLLM_MODEL || "route-llm";

function getClient(): OpenAI {
  const apiKey = process.env.CHATLLM_API_KEY;
  if (!apiKey) throw new AiConfigError("CHATLLM_API_KEY is not set. Add your Abacus.AI RouteLLM key to .env.");
  return new OpenAI({ apiKey, baseURL: BASE_URL, timeout: 240_000 });
}

export class AiConfigError extends Error {}

/** Asks the model for JSON matching `schema` and validates it. */
async function askForJson<T extends z.ZodTypeAny>(
  schema: T,
  name: string,
  system: string,
  user: string
): Promise<z.infer<T>> {
  const completion = await getClient().chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: zodResponseFormat(schema, name),
  });

  const choice = completion.choices[0];
  if (choice?.message?.refusal) throw new Error("ChatLLM declined this request. Try a different theme.");
  const text = choice?.message?.content ?? "";
  let json: unknown;
  try {
    // Some routed models wrap JSON in a code fence despite response_format.
    json = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new Error("ChatLLM's reply wasn't valid JSON. Try again.");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new Error("ChatLLM's reply didn't match the expected format. Try again.");
  return parsed.data;
}

const WRITER_SYSTEM = `You write the daily puzzle for "Case File", a short mystery game played in about five minutes.

How the game works:
- The player reads a briefing and meets exactly 3 suspects (name, role, short description, and their own statement).
- They see a board of 9 leads: 3 "question" (talk to someone), 3 "examine" (look at an object or document) and 3 "visit" (go to a place). Each lead shows only its label until followed.
- They may follow at most ${ACTIONS_PER_DAY} leads, then make one accusation.
- They can challenge a sentence in a suspect's statement by matching it to a lead that disproves it (contradictions).
- After naming the right culprit they pick the motive from three options: the real one and 2 decoys (decoyMotives).

What makes a good case:
- Fair: the culprit is provable from 2 or 3 key leads, possibly combined with details already in the briefing or suspect cards. List those in keyLeadIds. The logic must be airtight: after reading the key leads a careful player can rule out the other two suspects, not just suspect the culprit.
- Not obvious: no single lead names the culprit or makes it certain alone. At least two leads are red herrings that point plausibly at innocent suspects and can be explained away.
- Every suspect has a believable motive or opportunity, and every statement contains at least one checkable claim.
- Statements are 2-3 short sentences. Each contradiction copies one of those sentences exactly, character for character, and names the single lead that plainly disproves it. No other lead should disprove it. At least one lie belongs to an innocent suspect with a harmless reason, so catching a lie never proves guilt by itself.
- The motive can be worked out from the leads or suspect cards. Decoy motives are all reasons the culprit might have had, match the real one in length and tone, and are not supported by the evidence.
- Labels are neutral actions ("Examine the cake stand", "Question the barman") that never reveal what will be found.
- Results are 1-3 vivid, concrete sentences. Physical clues beat confessions.
- Cosy in tone: thefts, sabotage, forgeries, disappearances, pranks. No murder, gore or cruelty. British English.
- Suspect and lead ids are short lowercase slugs.

Reply with JSON only.`;

export async function draftCase(theme: string, notes: string, weekly: string): Promise<CaseData> {
  const draft = await askForJson(
    CaseSchema,
    "case_file",
    WRITER_SYSTEM,
    `Write a new case.\nTheme or setting: ${theme || "your choice: pick something fresh and specific"}\n${
      notes ? `Extra notes from the editor: ${notes}\n` : ""
    }${weekly || 'This case has no weekly clue: set weeklyClue to an empty string.'}\nBefore you finalise, check the key leads really do rule out both innocent suspects.`
  );
  // Models sometimes send extra decoys, or repeat the real motive among them. The editor only shows two.
  const decoys = new Set(draft.decoyMotives.map((m) => m.trim()).filter((m) => m && m !== draft.motive.trim()));
  return { ...draft, decoyMotives: Array.from(decoys).slice(0, DECOY_MOTIVES) };
}

const CheckSchema = z.object({
  suspectId: z.string().describe("The id of the suspect you accuse"),
  certain: z.boolean().describe("True only if the evidence rules out both other suspects"),
  reasoning: z.string().describe("2-4 sentences"),
});

export interface SolvabilityCheck {
  suspectId: string;
  certain: boolean;
  reasoning: string;
  matches: boolean;
}

/**
 * Plays the case as a player would, seeing only the key leads, and reports
 * whom it would accuse. A mismatch or low certainty means the case is unfair.
 */
export async function checkSolvable(c: CaseData): Promise<SolvabilityCheck> {
  const keyLeads = c.leads.filter((l) => c.keyLeadIds.includes(l.id));
  const dossier = [
    `Title: ${c.title}`,
    `Setting: ${c.setting}`,
    `Briefing: ${c.briefing}`,
    "",
    "Suspects:",
    ...c.suspects.map((s) => `- [${s.id}] ${s.name}, ${s.role}. ${s.description} Statement: "${s.statement}"`),
    "",
    "Leads you followed:",
    ...keyLeads.map((l) => `- ${l.label}: ${l.result}`),
  ].join("\n");

  const out = await askForJson(
    CheckSchema,
    "accusation",
    "You are a careful player of a daily mystery game. Accuse exactly one suspect by id using only the evidence given. Do not guess from genre conventions: set certain to false if the evidence does not rule out the others. Reply with JSON only.",
    dossier
  );
  return { ...out, matches: out.suspectId === c.culpritId };
}

export function aiErrorMessage(err: unknown): string {
  if (err instanceof AiConfigError) return err.message;
  if (err instanceof OpenAI.AuthenticationError) return "ChatLLM rejected the API key. Check CHATLLM_API_KEY in .env.";
  if (err instanceof OpenAI.RateLimitError) return "ChatLLM rate limit or credit limit hit. Wait and try again.";
  if (err instanceof OpenAI.APIConnectionTimeoutError) return "ChatLLM took too long to answer. Try again.";
  if (err instanceof OpenAI.APIError) return `ChatLLM error ${err.status ?? ""}: ${err.message}`;
  if (err instanceof Error) return err.message;
  return "Something went wrong talking to ChatLLM.";
}
