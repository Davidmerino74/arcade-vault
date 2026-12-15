"use server";
import { revalidateTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
export type SubmitScoreResult =
  { ok: true } | { ok: false; error: "invalid" | "failed" };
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
    gameId !== "asteroides" ||
    !NAME_RE.test(name) ||
    typeof score !== "number" ||
    !Number.isInteger(score) ||
    score < 0 ||
    score > MAX_SCORE
  ) {
    return { ok: false, error: "invalid" };
  }
  try {
    const { error } = await createPublicClient()
      .from("scores")
      .insert({ game_id: gameId, player_name: name, score });
    if (error) return { ok: false, error: "failed" };
  } catch {
    return { ok: false, error: "failed" };
  }
  // expire: 0 → el siguiente request ya ve la puntuación nueva (sin servir caché obsoleta).
  revalidateTag(`scores:${gameId}`, { expire: 0 });
  return { ok: true };
}
