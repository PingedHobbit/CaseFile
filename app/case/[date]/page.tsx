import type { Metadata } from "next";
import { Game } from "@/components/game/Game";
import { loadPlayableCase } from "@/lib/cases";
import { getCaseNumber } from "@/lib/utils";

interface Props {
  params: { date: string };
}

/** Names the case in link previews, since challenge links point here. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await loadPlayableCase(params.date);
  if (!c) return {};
  const title = `Case No. ${String(getCaseNumber(params.date)).padStart(3, "0")}: ${c.title}`;
  const description = "Can you crack it? Three suspects, four leads, one accusation.";
  return { title, description, openGraph: { title, description, type: "website", images: "/og.png" } };
}

export default function CasePage({ params }: Props) {
  return <Game date={params.date} />;
}
