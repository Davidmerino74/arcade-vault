import { HallBoard } from "@/components/hall-board";
import { getTopScores } from "@/lib/data/scores";

/** Top 10 real de ASTEROIDES (Server Component, lee de Supabase vía caché). */
export async function AsteroidsBoard() {
  const rows = await getTopScores("asteroides", 10);
  return <HallBoard rows={rows} boardKey="asteroides" />;
}
