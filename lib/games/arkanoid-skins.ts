// Paletas de Arkanoid. Todas son oscuras: no dependen de prefers-color-scheme.
import type { BlockColor } from "./arkanoid-levels";
import type { SkinId } from "./skins";
// Bloque dibujado por código; `stripe` los diferencia cuando se repite el tono.
export type BlockStyle = { color: string; stripe?: boolean };
export type ArkanoidArt = {
  blocks: Record<BlockColor, BlockStyle>;
  paddle: string;
  ball: string;
  wall: string; // marco izquierdo, techo y derecho
  glow: number; // radio del brillo en px lógicos; 0 = sin brillo
  hardEdges: boolean; // bloques macizos, pelota cuadrada
};
export type ArkanoidPalette = {
  background: string;
  overlay: string; // velo de la pantalla de inicio
  title: string;
  hint: string;
  art: ArkanoidArt | null; // null = sprites originales
};
export const ARKANOID_PALETTES: Record<SkinId, ArkanoidPalette> = {
  clasico: {
    background: "#000",
    overlay: "rgba(0,0,0,0.6)",
    title: "#fff",
    hint: "rgba(255,255,255,0.65)",
    art: null,
  },
  // Tokens del portal (app/globals.css)
  neon: {
    background: "#05050c",
    overlay: "rgba(5,5,12,0.7)",
    title: "#f5ff00",
    hint: "#00f5ff",
    art: {
      blocks: {
        gray: { color: "#8a8fb5" },
        red: { color: "#ff3b3b" },
        yellow: { color: "#f5ff00" },
        cyan: { color: "#00f5ff" },
        magenta: { color: "#c65cff" },
        hotpink: { color: "#ff006e" },
        green: { color: "#00ff88" },
      },
      paddle: "#00f5ff",
      ball: "#e6e9ff",
      wall: "#00a8b5",
      glow: 12,
      hardEdges: false,
    },
  },
  // Fósforo verde + ámbar: 5 tonos
  retro: {
    background: "#0b1006",
    overlay: "rgba(11,16,6,0.75)",
    title: "#e0f8a0",
    hint: "#9bc53d",
    art: {
      blocks: {
        gray: { color: "#7a9e45", stripe: true },
        red: { color: "#ffb000" },
        yellow: { color: "#e0f8a0" },
        cyan: { color: "#9bc53d" },
        magenta: { color: "#7a9e45" },
        hotpink: { color: "#ffb000", stripe: true },
        green: { color: "#e0f8a0", stripe: true },
      },
      paddle: "#e0f8a0",
      ball: "#e0f8a0",
      wall: "#7a9e45",
      glow: 0,
      hardEdges: true,
    },
  },
};
