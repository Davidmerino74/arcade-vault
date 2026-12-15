import { Suspense } from "react";
import { AsteroidsBoard } from "@/components/asteroids-board";
import { HallOfFame } from "@/components/hall-of-fame";
import { getGames } from "@/lib/data/games";

export default async function SalonPage() {
  const games = await getGames();
  return (
    <HallOfFame
      games={games}
      realBoard={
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
          <AsteroidsBoard />
        </Suspense>
      }
    />
  );
}
