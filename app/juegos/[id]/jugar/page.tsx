import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GamePlayer } from "@/components/game-player";
import { getGame, getGames } from "@/lib/data/games";

export async function generateStaticParams() {
  try {
    const games = await getGames();
    return games.map((g) => ({ id: g.id }));
  } catch {
    // Sin acceso a la BD en build: sin rutas pregeneradas, se renderiza bajo demanda.
    return [];
  }
}

// `params` es dato de URL: se lee dentro de <Suspense> para que el resto de la
// ruta sea un App Shell compartido entre todos los enlaces.
export default function PlayPage({
  params,
}: PageProps<"/juegos/[id]/jugar">) {
  return (
    <Suspense fallback={<PlayerFallback />}>
      <Player params={params} />
    </Suspense>
  );
}

function PlayerFallback() {
  return (
    <div className="av-player">
      <div className="player-hud" style={{ minHeight: 78 }} />
      <div className="crt">
        <div className="crt-screen" />
      </div>
    </div>
  );
}

async function Player({
  params,
}: {
  params: PageProps<"/juegos/[id]/jugar">["params"];
}) {
  const { id } = await params;
  const game = await getGame(id);
  if (!game) notFound();

  return <GamePlayer id={game.id} title={game.title} />;
}
