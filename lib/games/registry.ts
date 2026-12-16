// Registro cliente de juegos con motor real. `games.playable` en BD decide
// qué juegos aceptan scores; este registro decide cuáles tienen motor.
import type { ComponentType, RefObject } from "react";
import { AsteroidsCanvas } from "@/components/games/asteroids-canvas";
import { TetrisCanvas } from "@/components/games/tetris-canvas";
import { ArkanoidCanvas } from "@/components/games/arkanoid-canvas";
import { SnakeCanvas } from "@/components/games/snake-canvas";
import type { SkinId } from "@/lib/games/skins";
export type GameStats = {
  score: number;
  level: number;
  lives?: number;
  lines?: number;
  length?: number;
};
export type GameStatus = "ready" | "playing" | "paused" | "over";
export type TouchButton = {
  code: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" | "Space";
  label: string; // texto visible
  ariaLabel: string;
  zone: "pad" | "action"; // pad = izquierda, action = derecha
  repeat?: boolean; // repite mientras se mantiene
};
export type GameHandle = {
  press(code: TouchButton["code"], repeat?: boolean): void;
  release(code: TouchButton["code"]): void;
  pause(): void;
  resume(): void;
  end(): void;
  restart(): void;
  destroy(): void;
  setSkin?(skin: SkinId): void; // solo juegos con skins
};
export type GameCanvasProps = {
  gameRef: RefObject<GameHandle | null>;
  onStats: (stats: GameStats) => void;
  onStatus: (status: GameStatus) => void;
};
export type GameEntry = {
  Canvas: ComponentType<GameCanvasProps>;
  hud: { lives: boolean; lines: boolean; length?: boolean }; // qué contadores muestra el HUD
  initial: GameStats;
  skins?: boolean; // muestra el selector de skins
  touch: readonly TouchButton[]; // botones en pantalla (táctil)
};
const LEFT: TouchButton = {
  code: "ArrowLeft",
  label: "◀",
  ariaLabel: "Izquierda",
  zone: "pad",
};
const RIGHT: TouchButton = {
  code: "ArrowRight",
  label: "▶",
  ariaLabel: "Derecha",
  zone: "pad",
};
export const GAME_REGISTRY: Record<string, GameEntry> = {
  asteroides: {
    touch: [
      { ...LEFT, ariaLabel: "Girar a la izquierda" },
      { ...RIGHT, ariaLabel: "Girar a la derecha" },
      { code: "ArrowUp", label: "▲", ariaLabel: "Empuje", zone: "action" },
      { code: "Space", label: "FUEGO", ariaLabel: "Disparar", zone: "action" },
    ],
    Canvas: AsteroidsCanvas,
    hud: { lives: true, lines: false },
    initial: { score: 0, lives: 3, level: 1 },
    skins: true,
  },
  tetris: {
    touch: [
      { ...LEFT, repeat: true },
      { ...RIGHT, repeat: true },
      {
        code: "ArrowDown",
        label: "▼",
        ariaLabel: "Bajar",
        zone: "pad",
        repeat: true,
      },
      { code: "ArrowUp", label: "GIRAR", ariaLabel: "Girar", zone: "action" },
      {
        code: "Space",
        label: "CAÍDA",
        ariaLabel: "Caída rápida",
        zone: "action",
      },
    ],
    Canvas: TetrisCanvas,
    hud: { lives: false, lines: true },
    initial: { score: 0, lines: 0, level: 1 },
  },
  arkanoid: {
    touch: [LEFT, RIGHT],
    Canvas: ArkanoidCanvas,
    hud: { lives: true, lines: false },
    initial: { score: 0, lives: 3, level: 1 },
    skins: true,
  },
  snake: {
    touch: [
      LEFT,
      { code: "ArrowUp", label: "▲", ariaLabel: "Arriba", zone: "pad" },
      { code: "ArrowDown", label: "▼", ariaLabel: "Abajo", zone: "pad" },
      RIGHT,
    ],
    Canvas: SnakeCanvas,
    hud: { lives: false, lines: false, length: true },
    initial: { score: 0, level: 1, length: 3 },
    skins: true,
  },
};
