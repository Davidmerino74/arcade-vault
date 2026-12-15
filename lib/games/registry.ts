// Registro cliente de juegos con motor real. `games.playable` en BD decide
// qué juegos aceptan scores; este registro decide cuáles tienen motor.
import type { ComponentType, RefObject } from "react";
import { AsteroidsCanvas } from "@/components/games/asteroids-canvas";
import { TetrisCanvas } from "@/components/games/tetris-canvas";
import { ArkanoidCanvas } from "@/components/games/arkanoid-canvas";
export type GameStats = {
  score: number;
  level: number;
  lives?: number;
  lines?: number;
};
export type GameStatus = "ready" | "playing" | "paused" | "over";
export type GameHandle = {
  pause(): void;
  resume(): void;
  end(): void;
  restart(): void;
  destroy(): void;
};
export type GameCanvasProps = {
  gameRef: RefObject<GameHandle | null>;
  onStats: (stats: GameStats) => void;
  onStatus: (status: GameStatus) => void;
};
export type GameEntry = {
  Canvas: ComponentType<GameCanvasProps>;
  hud: { lives: boolean; lines: boolean }; // qué contadores muestra el HUD
  initial: GameStats;
};
export const GAME_REGISTRY: Record<string, GameEntry> = {
  asteroides: {
    Canvas: AsteroidsCanvas,
    hud: { lives: true, lines: false },
    initial: { score: 0, lives: 3, level: 1 },
  },
  tetris: {
    Canvas: TetrisCanvas,
    hud: { lives: false, lines: true },
    initial: { score: 0, lines: 0, level: 1 },
  },
  arkanoid: {
    Canvas: ArkanoidCanvas,
    hud: { lives: true, lines: false },
    initial: { score: 0, lives: 3, level: 1 },
  },
};
