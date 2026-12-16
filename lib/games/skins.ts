// Contrato común de skins. Cada juego declara Record<SkinId, <Juego>Palette>.
export const SKIN_IDS = ["clasico", "neon", "retro"] as const;
export type SkinId = (typeof SKIN_IDS)[number];
export const DEFAULT_SKIN: SkinId = "clasico";
export const SKIN_NAMES: Record<SkinId, string> = {
  clasico: "CLÁSICO",
  neon: "NEÓN",
  retro: "RETRO",
};
export const isSkinId = (value: unknown): value is SkinId =>
  SKIN_IDS.includes(value as SkinId);
