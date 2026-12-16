// Paletas de Asteroides. Todas son oscuras: no dependen de prefers-color-scheme.
import type { SkinId } from "./skins";
export type AsteroidsPalette = {
  background: string;
  ship: string;
  flame: string;
  asteroid: string;
  bullet: string;
  powerUp: string; // rombo "3x" y su contador
  particle: string;
  overlay: string; // velo de la pantalla de inicio
  title: string;
  hint: string;
  glow: number; // radio del brillo en px lógicos; 0 = sin brillo
  lineScale: number; // multiplicador del grosor de trazo
  hardEdges: boolean; // esquinas en pico, balas y partículas cuadradas
};
export const ASTEROIDS_PALETTES: Record<SkinId, AsteroidsPalette> = {
  clasico: {
    background: "#000",
    ship: "#fff",
    flame: "rgba(255, 130, 0, 0.85)",
    asteroid: "#fff",
    bullet: "#fff",
    powerUp: "#0ff",
    particle: "#fff",
    overlay: "rgba(0,0,0,0.6)",
    title: "#fff",
    hint: "rgba(255,255,255,0.65)",
    glow: 0,
    lineScale: 1,
    hardEdges: false,
  },
  // Tokens del portal (app/globals.css)
  neon: {
    background: "#05050c",
    ship: "#00f5ff",
    flame: "#ff8a00",
    asteroid: "#ff006e",
    bullet: "#f5ff00",
    powerUp: "#00ff88",
    particle: "#ff5ca8",
    overlay: "rgba(5,5,12,0.7)",
    title: "#f5ff00",
    hint: "#00f5ff",
    glow: 10,
    lineScale: 4 / 3,
    hardEdges: false,
  },
  // Fósforo verde + ámbar: 5 tonos
  retro: {
    background: "#0b1006",
    ship: "#e0f8a0",
    flame: "#ffb000",
    asteroid: "#7a9e45",
    bullet: "#e0f8a0",
    powerUp: "#ffb000",
    particle: "#9bc53d",
    overlay: "rgba(11,16,6,0.75)",
    title: "#e0f8a0",
    hint: "#9bc53d",
    glow: 0,
    lineScale: 2,
    hardEdges: true,
  },
};
