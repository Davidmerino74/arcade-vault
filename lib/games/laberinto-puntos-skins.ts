// Paletas de LABERINTO NEÓN. Todas son oscuras: no dependen de prefers-color-scheme.
import { MAZES } from "./laberinto-puntos-mazes";
import type { SkinId } from "./skins";
export type SentinelKind = "rastreador" | "interceptor" | "patrulla" | "eco";
export type LaberintoPalette = {
  bg: string;
  walls: readonly [string, string, string]; // uno por laberinto, en orden de MAZES
  wallGlow: number; // shadowBlur de los muros en px de bitmap; 0 = sin brillo
  flash: string; // muros al completar el laberinto
  bit: string;
  core: string;
  volta: string; // jugador y su chispa de cortocircuito
  voltaCore: string;
  chip: string; // premio
  sentinels: Record<SentinelKind, string>; // también el marco de su terminal
  stunned: string;
  stunnedBlink: string;
  eye: string;
  overlay: string; // velo de la pantalla de inicio
  title: string;
  hint: string;
  glow: number; // brillo de jugador y centinelas en px lógicos; 0 = sin brillo
  hardEdges: boolean; // sin curvas: estela cuadrada, ECO octogonal
};
export const LABERINTO_PALETTES: Record<SkinId, LaberintoPalette> = {
  clasico: {
    bg: "#05060F",
    walls: [MAZES[0].wall, MAZES[1].wall, MAZES[2].wall],
    wallGlow: 8,
    flash: "#FFFFFF",
    bit: "#FFE94A",
    core: "#FFE94A",
    volta: "#FFE94A",
    voltaCore: "#FFFFFF",
    chip: "#39FF88",
    sentinels: {
      rastreador: "#C6FF3D",
      interceptor: "#9B5CFF",
      patrulla: "#3D7BFF",
      eco: "#F4F4FF",
    },
    stunned: "#7C8DB5",
    stunnedBlink: "#FFFFFF",
    eye: "#FFFFFF",
    overlay: "rgba(5, 6, 15, 0.78)",
    title: "#FFE94A",
    hint: "#CFE9FF",
    glow: 0,
    hardEdges: false,
  },
  // Tokens del portal sobre casi negro; brillo en muros, jugador y centinelas.
  neon: {
    bg: "#05050c",
    walls: ["#00f5ff", "#ff006e", "#00ff88"],
    wallGlow: 14,
    flash: "#e6e9ff",
    bit: "#f5ff00",
    core: "#f5ff00",
    volta: "#f5ff00",
    voltaCore: "#ffffff",
    chip: "#00ff88",
    sentinels: {
      rastreador: "#ff006e",
      interceptor: "#b45cff",
      patrulla: "#00f5ff",
      eco: "#e6e9ff",
    },
    stunned: "#8a8fb5",
    stunnedBlink: "#e6e9ff",
    eye: "#e6e9ff",
    overlay: "rgba(5, 5, 12, 0.82)",
    title: "#f5ff00",
    hint: "#00f5ff",
    glow: 8,
    hardEdges: false,
  },
  // Fósforo verde + ámbar: 5 tonos. Ámbar = peligro, claro = jugador y premio.
  retro: {
    bg: "#0b1006",
    walls: ["#7a9e45", "#9bc53d", "#7a9e45"],
    wallGlow: 0,
    flash: "#e0f8a0",
    bit: "#9bc53d",
    core: "#e0f8a0",
    volta: "#e0f8a0",
    voltaCore: "#0b1006",
    chip: "#e0f8a0",
    sentinels: {
      rastreador: "#ffb000",
      interceptor: "#ffb000",
      patrulla: "#ffb000",
      eco: "#ffb000",
    },
    stunned: "#7a9e45",
    stunnedBlink: "#e0f8a0",
    eye: "#e0f8a0",
    overlay: "rgba(11, 16, 6, 0.85)",
    title: "#e0f8a0",
    hint: "#9bc53d",
    glow: 0,
    hardEdges: true,
  },
};
