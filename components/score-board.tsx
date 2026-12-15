import { HallBoard } from "@/components/hall-board";
import { getTopScores } from "@/lib/data/scores";

/** Top 10 real de un juego (Server Component, lee de Supabase vía caché). */
export async function ScoreBoard({ gameId }: { gameId: string }) {
  const rows = await getTopScores(gameId, 10);
  return <HallBoard rows={rows} boardKey={gameId} />;
}
