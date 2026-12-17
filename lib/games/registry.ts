// Registro cliente de juegos con motor real. `games.playable` en BD decide
// qué juegos aceptan scores; este registro decide cuáles tienen motor.
import type { ComponentType, RefObject } from "react";
import { AsteroidsCanvas } from "@/components/games/asteroids-canvas";
import { TetrisCanvas } from "@/components/games/tetris-canvas";
import { ArkanoidCanvas } from "@/components/games/arkanoid-canvas";
import { SnakeCanvas } from "@/components/games/snake-canvas";
import { AjoloteCanvas } from "@/components/games/ajolote-canvas";
import { LaberintoPuntosCanvas } from "@/components/games/laberinto-puntos-canvas";
import type { SkinId } from "@/lib/games/skins";
export type GameStats = {
  score: number;
  level: number;
  lives?: number;
  lines?: number;
  length?: number;
};
export type GameStatus = "ready" | "playing" | "paused" | "over";
type TouchArrow = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";
// El gamepad dibuja siempre cruceta, B y A; aquí van solo los botones en uso.
export type TouchButton = {
  ariaLabel: string;
  repeat?: boolean; // repite mientras se mantiene
} & (
  | { zone: "pad"; code: TouchArrow } // cruceta
  | {
      zone: "action";
      slot: "a" | "b"; // a = magenta (derecha), b = cian
      label: string; // rótulo bajo el botón
      code: TouchArrow | "Space";
    }
);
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
const LEFT = {
  code: "ArrowLeft",
  ariaLabel: "Izquierda",
  zone: "pad",
} satisfies TouchButton;
const RIGHT = {
  code: "ArrowRight",
  ariaLabel: "Derecha",
  zone: "pad",
} satisfies TouchButton;
export const GAME_REGISTRY: Record<string, GameEntry> = {
  asteroides: {
    touch: [
      { ...LEFT, ariaLabel: "Girar a la izquierda" },
      { ...RIGHT, ariaLabel: "Girar a la derecha" },
      {
        code: "ArrowUp",
        label: "EMPUJE",
        ariaLabel: "Empuje",
        zone: "action",
        slot: "b",
      },
      {
        code: "Space",
        label: "FUEGO",
        ariaLabel: "Disparar",
        zone: "action",
        slot: "a",
      },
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
        ariaLabel: "Bajar",
        zone: "pad",
        repeat: true,
      },
      {
        code: "ArrowUp",
        label: "GIRAR",
        ariaLabel: "Girar",
        zone: "action",
        slot: "a",
      },
      {
        code: "Space",
        label: "CAÍDA",
        ariaLabel: "Caída rápida",
        zone: "action",
        slot: "b",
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
      { code: "ArrowUp", ariaLabel: "Arriba", zone: "pad" },
      { code: "ArrowDown", ariaLabel: "Abajo", zone: "pad" },
      RIGHT,
    ],
    Canvas: SnakeCanvas,
    hud: { lives: false, lines: false, length: true },
    initial: { score: 0, level: 1, length: 3 },
    skins: true,
  },
  ajolote: {
    touch: [
      LEFT,
      { code: "ArrowUp", ariaLabel: "Arriba", zone: "pad" },
      { code: "ArrowDown", ariaLabel: "Abajo", zone: "pad" },
      RIGHT,
    ],
    Canvas: AjoloteCanvas,
    hud: { lives: true, lines: false },
    initial: { score: 0, lives: 3, level: 1 },
    skins: true,
  },
  "laberinto-puntos": {
    touch: [
      LEFT,
      { code: "ArrowUp", ariaLabel: "Arriba", zone: "pad" },
      { code: "ArrowDown", ariaLabel: "Abajo", zone: "pad" },
      RIGHT,
    ],
    Canvas: LaberintoPuntosCanvas,
    hud: { lives: true, lines: false },
    initial: { score: 0, lives: 3, level: 1 },
    skins: true,
  },
};
