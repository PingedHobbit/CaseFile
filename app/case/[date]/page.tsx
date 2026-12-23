import { Game } from "@/components/game/Game";

export default function ArchivedCasePage({ params }: { params: { date: string } }) {
  return <Game date={params.date} />;
}
