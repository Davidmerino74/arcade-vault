import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
export type ScoreEntry = {
  rank: number;
  name: string;
  score: number;
  date: string;
};
/** Formato del mock actual: DD/MM/AAAA (UTC, para que no dependa del servidor). */
function formatDate(iso: string): string {
  const d = new Date(iso);
  const day = String(d.getUTCDate()).padStart(2, "0");
  const mon = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${day}/${mon}/${d.getUTCFullYear()}`;
}
/** Top de un juego: puntuación desc y, en empate, gana la más antigua. */
export async function getTopScores(
  gameId: string,
  limit = 10,
): Promise<ScoreEntry[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(`scores:${gameId}`);
  const { data, error } = await createPublicClient()
    .from("scores")
    .select("player_name, score, created_at")
    .eq("game_id", gameId)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw new Error(`getTopScores: ${error.message}`);
  return data.map((row, i) => ({
    rank: i + 1,
    name: row.player_name,
    score: row.score,
    date: formatDate(row.created_at),
  }));
}
