import { Suspense, type ReactNode } from "react";
import { HallOfFame } from "@/components/hall-of-fame";
import { ScoreBoard } from "@/components/score-board";
import { getGames } from "@/lib/data/games";

export default async function SalonPage() {
  const games = await getGames();
  const realBoards: Record<string, ReactNode> = {};
  for (const g of games) {
    if (!g.playable) continue;
    realBoards[g.id] = (
      <Suspense
        fallback={
          <div
            className="pixel"
            style={{ textAlign: "center", padding: 80, fontSize: 12 }}
          >
            CARGANDO…
          </div>
        }
      >
        <ScoreBoard gameId={g.id} />
      </Suspense>
    );
  }
  return <HallOfFame games={games} realBoards={realBoards} />;
}
