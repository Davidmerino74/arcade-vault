// Paletas de Ajolote. Todas son oscuras: no dependen de prefers-color-scheme.
import type { SkinId } from "./skins";
export type Shape = {
  fill: string;
  stroke: string | null; // contorno; null = solo relleno
};
export type AjolotePalette = {
  night: string; // carretera y fila de refugios
  water: string;
  ripple: string;
  safe: string;
  safeEdge: string | null; // límite de las franjas seguras; null = sin línea
  lane: string;
  refuge: string;
  refugeEdge: string;
  boat: Shape;
  arch: string;
  flowers: readonly [string, string, string];
  lily: Shape;
  lilySunk: Shape; // con contorno, se dibuja discontinuo
  triciclo: string;
  rider: string;
  combi: string;
  camion: string;
  cab: string;
  wheel: string; // ruedas y ventanas
  rim: string;
  skin: string;
  gills: string;
  eye: string;
  outline: string | null; // silueta oscura del ajolote; null = sin ella
  death: string;
  timeOk: string;
  timeLow: string;
  overlay: string; // velo de la pantalla de inicio
  title: string;
  hint: string;
  glow: number; // radio del brillo en px lógicos; 0 = sin brillo
  hardEdges: boolean; // sin curvas ni remates redondos
};
export const AJOLOTE_PALETTES: Record<SkinId, AjolotePalette> = {
  clasico: {
    night: "#0a0a18",
    water: "#07283a",
    ripple: "rgba(0, 245, 255, 0.18)",
    safe: "#2a1f45",
    safeEdge: null,
    lane: "rgba(255, 255, 255, 0.16)",
    refuge: "#0f3b2a",
    refugeEdge: "#00ff88",
    boat: { fill: "#b5642a", stroke: null },
    arch: "#f5ff00",
    flowers: ["#ff006e", "#00f5ff", "#00ff88"],
    lily: { fill: "#00a866", stroke: null },
    lilySunk: { fill: "rgba(0, 168, 102, 0.3)", stroke: null },
    triciclo: "#f5ff00",
    rider: "#00f5ff",
    combi: "#00f5ff",
    camion: "#ff006e",
    cab: "#f5ff00",
    wheel: "#05050c",
    rim: "rgba(255, 255, 255, 0.5)",
    skin: "#ff8fc0",
    gills: "#ff006e",
    eye: "#0a0a18",
    outline: null,
    death: "#ff006e",
    timeOk: "#00ff88",
    timeLow: "#ff006e",
    overlay: "rgba(5, 5, 12, 0.78)",
    title: "#f5ff00",
    hint: "#c8d0ff",
    glow: 0,
    hardEdges: false,
  },
  // Tokens del portal. Peligros macizos; apoyos huecos con contorno.
  neon: {
    night: "#05050c",
    water: "#031a2b",
    ripple: "rgba(0, 245, 255, 0.16)",
    safe: "#170d2e",
    safeEdge: "#b45cff",
    lane: "rgba(230, 233, 255, 0.18)",
    refuge: "#00261a",
    refugeEdge: "#00ff88",
    boat: { fill: "#241004", stroke: "#ff9a2e" },
    arch: "#f5ff00",
    flowers: ["#ff006e", "#00f5ff", "#00ff88"],
    lily: { fill: "#003524", stroke: "#00ff88" },
    lilySunk: { fill: "#031a2b", stroke: "#2f8f6a" },
    triciclo: "#f5ff00",
    rider: "#00f5ff",
    combi: "#00f5ff",
    camion: "#ff006e",
    cab: "#f5ff00",
    wheel: "#05050c",
    rim: "#e6e9ff",
    skin: "#ff8fc0",
    gills: "#ff3d91",
    eye: "#05050c",
    outline: "#05050c",
    death: "#ff006e",
    timeOk: "#00ff88",
    timeLow: "#ff006e",
    overlay: "rgba(5, 5, 12, 0.82)",
    title: "#f5ff00",
    hint: "#00f5ff",
    glow: 10,
    hardEdges: false,
  },
  // Fósforo verde + ámbar: 6 tonos. Ámbar = peligro, claro = jugador.
  retro: {
    night: "#0b1006",
    water: "#16220c",
    ripple: "rgba(155, 197, 61, 0.25)",
    safe: "#0b1006",
    safeEdge: "#7a9e45",
    lane: "#16220c",
    refuge: "#16220c",
    refugeEdge: "#9bc53d",
    boat: { fill: "#0b1006", stroke: "#9bc53d" },
    arch: "#9bc53d",
    flowers: ["#7a9e45", "#7a9e45", "#7a9e45"],
    lily: { fill: "#0b1006", stroke: "#9bc53d" },
    lilySunk: { fill: "#16220c", stroke: "#7a9e45" },
    triciclo: "#ffb000",
    rider: "#e0f8a0",
    combi: "#ffb000",
    camion: "#ffb000",
    cab: "#e0f8a0",
    wheel: "#0b1006",
    rim: "#e0f8a0",
    skin: "#e0f8a0",
    gills: "#9bc53d",
    eye: "#0b1006",
    outline: "#0b1006",
    death: "#ffb000",
    timeOk: "#9bc53d",
    timeLow: "#ffb000",
    overlay: "rgba(11, 16, 6, 0.85)",
    title: "#e0f8a0",
    hint: "#9bc53d",
    glow: 0,
    hardEdges: true,
  },
};
