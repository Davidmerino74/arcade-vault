import { cacheLife, cacheTag } from "next/cache";
import type { AccentColor, Category, Game } from "@/lib/games";
import { createPublicClient } from "@/lib/supabase/public";
import type { Database } from "@/lib/supabase/database.types";
type GameRow = Database["public"]["Tables"]["games"]["Row"];
function toGame(row: GameRow): Game {
  return {
    id: row.id,
    title: row.title,
    short: row.short,
    long: row.long,
    cat: row.cat as Category,
    cover: row.cover,
    color: row.color as AccentColor,
    best: row.best,
    plays: row.plays,
    playable: row.playable,
  };
}
/** Catálogo completo, en el orden de `position`. */
export async function getGames(): Promise<Game[]> {
  "use cache";
  cacheLife("days");
  cacheTag("games");
  const { data, error } = await createPublicClient()
    .from("games")
    .select("*")
    .order("position", { ascending: true });
  if (error) throw new Error(`getGames: ${error.message}`);
  return data.map(toGame);
}
/** Un juego por id, o `null` si no existe. */
export async function getGame(id: string): Promise<Game | null> {
  "use cache";
  cacheLife("days");
  cacheTag("games");
  const { data, error } = await createPublicClient()
    .from("games")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`getGame: ${error.message}`);
  return data ? toGame(data) : null;
}
