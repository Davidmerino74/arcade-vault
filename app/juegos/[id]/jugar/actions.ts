"use server";
import { revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export type SubmitScoreResult =
  { ok: true } | { ok: false; error: "invalid" | "reserved" | "failed" };
const NAME_RE = /^[A-Z0-9_ ]{1,12}$/;
const MAX_SCORE = 999999;
export async function submitScore(input: {
  gameId: string;
  name: string;
  score: number;
}): Promise<SubmitScoreResult> {
  const gameId = input?.gameId;
  const name =
    typeof input?.name === "string" ? input.name.trim().toUpperCase() : "";
  const score = input?.score;
  if (
    typeof gameId !== "string" ||
    typeof score !== "number" ||
    !Number.isInteger(score) ||
    score < 0 ||
    score > MAX_SCORE
  ) {
    return { ok: false, error: "invalid" };
  }
  try {
    const supabase = await createClient();
    // `playable` en BD es la única fuente de verdad de qué juegos aceptan scores.
    const { data: game, error: gameError } = await supabase
      .from("games")
      .select("id")
      .eq("id", gameId)
      .eq("playable", true)
      .maybeSingle();
    if (gameError) return { ok: false, error: "failed" };
    if (!game) return { ok: false, error: "invalid" };
    // La sesión y el nombre los decide el servidor, no lo que envía el cliente.
    const { data: auth } = await supabase.auth.getClaims();
    let userId: string | null = null;
    let playerName = name;
    if (auth?.claims) {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", auth.claims.sub)
        .maybeSingle();
      if (profileError) return { ok: false, error: "failed" };
      if (profile) {
        userId = auth.claims.sub;
        playerName = profile.username;
      }
    }
    if (!userId) {
      if (!NAME_RE.test(playerName)) return { ok: false, error: "invalid" };
      const { data: owner, error: ownerError } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", playerName)
        .maybeSingle();
      if (ownerError) return { ok: false, error: "failed" };
      if (owner) return { ok: false, error: "reserved" };
    }
    const { error } = await supabase.from("scores").insert({
      game_id: gameId,
      player_name: playerName,
      score,
      user_id: userId,
    });
    if (error) return { ok: false, error: "failed" };
  } catch {
    return { ok: false, error: "failed" };
  }
  // expire: 0 → el siguiente request ya ve la puntuación nueva (sin servir caché obsoleta).
  revalidateTag(`scores:${gameId}`, { expire: 0 });
  return { ok: true };
}
