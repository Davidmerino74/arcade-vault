// Paletas de Snake. Todas son oscuras: no dependen de prefers-color-scheme.
import type { SkinId } from "./skins";
export type FruitStyle =
  | { kind: "original" }
  | { kind: "outline"; color: string } // sprite original con contorno
  | { kind: "duotone"; main: string; light: string }; // sprite teñido a 2 tonos
export type SnakePalette = {
  background: string;
  checker: string | null; // damero; null = fondo liso
  wall: string | null; // marco de los muros; null = sin marco
  head: string;
  body: readonly [string, string]; // segmentos pares e impares
  bodyStroke: string | null; // contorno del cuerpo
  eye: string;
  fruit: FruitStyle;
  fruitFallback: readonly string[]; // círculos si no carga el spritesheet
  overlay: string; // velo de la pantalla de inicio
  title: string;
  hint: string;
  glow: number; // radio del brillo en px lógicos; 0 = sin brillo
  hardEdges: boolean; // ojos cuadrados y esquinas en pico
};
export const SNAKE_PALETTES: Record<SkinId, SnakePalette> = {
  clasico: {
    background: "#05050d",
    checker: "rgba(255,255,255,0.035)",
    wall: null,
    head: "#7dffc0",
    body: ["#00e07a", "#00ff88"],
    bodyStroke: null,
    eye: "#0a0a18",
    fruit: { kind: "original" },
    fruitFallback: ["#ff4fa3", "#ffd54f", "#e040fb", "#ff7700"],
    overlay: "rgba(0,0,0,0.6)",
    title: "#fff",
    hint: "rgba(255,255,255,0.65)",
    glow: 0,
    hardEdges: false,
  },
  // Tokens del portal (app/globals.css)
  neon: {
    background: "#05050c",
    checker: "rgba(0,245,255,0.04)",
    wall: "#ff006e",
    head: "#00f5ff",
    body: ["#00434a", "#00434a"],
    bodyStroke: "#00f5ff",
    eye: "#05050c",
    fruit: { kind: "outline", color: "#f5ff00" },
    fruitFallback: ["#f5ff00"],
    overlay: "rgba(5,5,12,0.75)",
    title: "#f5ff00",
    hint: "#00f5ff",
    glow: 10,
    hardEdges: false,
  },
  // Fósforo verde + ámbar: 5 tonos
  retro: {
    background: "#0b1006",
    checker: null,
    wall: "#7a9e45",
    head: "#e0f8a0",
    body: ["#7a9e45", "#9bc53d"],
    bodyStroke: null,
    eye: "#0b1006",
    fruit: { kind: "duotone", main: "#ffb000", light: "#e0f8a0" },
    fruitFallback: ["#ffb000"],
    overlay: "rgba(11,16,6,0.8)",
    title: "#e0f8a0",
    hint: "#9bc53d",
    glow: 0,
    hardEdges: true,
  },
};
