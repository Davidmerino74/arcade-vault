// SPEC 14: motor de LABERINTO NEÓN. Sin React: recibe el canvas y expone GameHandle.
// Rejilla 32×24 de 20 px; las posiciones se miden en celdas.
import {
  chooseDirection,
  crossingAhead,
  cellIndex,
  distanceMap,
  DX,
  DY,
  exits,
  isTerminal,
  opposite,
  randomDirection,
  step,
  type Dir,
} from "./laberinto-puntos-ai";
import { COLS, MAZES, ROWS, type MazeDef } from "./laberinto-puntos-mazes";
import {
  LABERINTO_PALETTES,
  type SentinelKind,
} from "./laberinto-puntos-skins";
import { DEFAULT_SKIN } from "./skins";
import { TOUCH_QUERY } from "./touch";
import type { GameHandle } from "./registry";
export type LaberintoStatus = "ready" | "playing" | "paused" | "over";
export type LaberintoStats = {
  score: number;
  lives: number;
  level: number;
};
export type LaberintoCallbacks = {
  onStats: (stats: LaberintoStats) => void; // solo cuando cambia algún valor
  onStatus: (status: LaberintoStatus) => void; // en cada transición
};
const CELL = 20;
const W = COLS * CELL; // 640
const H = ROWS * CELL; // 480
const START: readonly [number, number] = [15, 12];
const START_LIVES = 3;
const BONUS_LIFE_SCORE = 10000;
const MAX_SCORE = 999999;
const MAX_FRAME_MS = 50;
const SUBSTEP_MS = 10; // sin atravesar centinelas a alta velocidad
const HIT = 0.6; // distancia de captura/formateo, en celdas
const BIT_POINTS = 10;
const CORE_POINTS = 50;
const CLEAR_POINTS = 500;
const FORMAT_POINTS = [200, 400, 800, 1600];
const CHIP_AT = [70, 170];
const CHIP_MS = 9000;
const DEATH_MS = 1000;
const CLEAR_MS = 1500;
const BLINK_MS = 1500; // parpadeo final de la sobrecarga
const REBOOT_MS = 4000; // centinela formateado vuelve a salir
const RELEASE_MS = [0, 2000, 4000, 6000];
const ECO_SAMPLE_MS = 100;
const ECO_DELAY = 30; // muestras: 3 s
const INTERCEPT_REACH = 8;
const PATROL_CHASE = 6;
const PATROL_GIVE_UP = 10;
const DIRECTION_KEYS: Record<string, Dir> = {
  ArrowUp: 0,
  KeyW: 0,
  ArrowRight: 1,
  KeyD: 1,
  ArrowDown: 2,
  KeyS: 2,
  ArrowLeft: 3,
  KeyA: 3,
};
type Kind = SentinelKind;
type Mover = {
  col: number; // última celda cuyo centro se alcanzó
  row: number;
  dir: Dir;
  p: number; // progreso hacia la celda siguiente, 0..1
  moving: boolean;
};
type Sentinel = Mover & {
  kind: Kind;
  home: readonly [number, number];
  factor: number;
  wait: number; // ms hasta salir de la terminal; < 0 = fuera
  stunned: boolean;
  chasing: boolean; // PATRULLA
  patrol: number; // PATRULLA: índice del núcleo objetivo
};
const SENTINELS: readonly {
  kind: Kind;
  home: readonly [number, number];
  factor: number;
}[] = [
  { kind: "rastreador", home: [1, 1], factor: 0.9 },
  { kind: "interceptor", home: [30, 1], factor: 1 },
  { kind: "patrulla", home: [1, 22], factor: 1.05 },
  { kind: "eco", home: [30, 22], factor: 1 },
];
export function createLaberinto(
  canvas: HTMLCanvasElement,
  callbacks: LaberintoCallbacks,
): GameHandle {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D no disponible");
  const ctx: CanvasRenderingContext2D = context;
  // Laberinto pintado una vez por color y escala (los muros llevan brillo).
  const mazeCache = new Map<string, HTMLCanvasElement>();
  let palette = LABERINTO_PALETTES[DEFAULT_SKIN];
  let status: LaberintoStatus = "ready";
  let score = 0;
  let lives = START_LIVES;
  let level = 1;
  let bonusGiven = false;
  let maze: MazeDef = MAZES[0];
  let items = new Uint8Array(COLS * ROWS); // 1 bit, 2 núcleo
  let bitsLeft = 0;
  let bitsEaten = 0;
  let distances = new Map<number, Int16Array>();
  const volta: Mover = { col: 0, row: 0, dir: 3, p: 0, moving: false };
  let wanted: Dir | null = null;
  let sentinels: Sentinel[] = [];
  let overloadMs = 0;
  let chain = 0;
  let chipMs = 0;
  let deadMs = 0; // > 0: cortocircuito
  let clearMs = 0; // > 0: muros parpadeando antes del siguiente laberinto
  let history: number[] = []; // celdas de VOLTA para ECO
  let sampleMs = 0;
  let clock = 0; // segundos; animaciones
  let trail: [number, number][] = [];
  let sentStats: LaberintoStats | null = null;
  let lastTime: number | null = null;
  let frame = 0;
  function emitStats() {
    if (
      sentStats &&
      sentStats.score === score &&
      sentStats.lives === lives &&
      sentStats.level === level
    )
      return;
    sentStats = { score, lives, level };
    callbacks.onStats(sentStats);
  }
  function setStatus(next: LaberintoStatus) {
    if (status === next) return;
    status = next;
    callbacks.onStatus(next);
  }
  function addScore(points: number) {
    score = Math.min(MAX_SCORE, score + points);
    if (!bonusGiven && score >= BONUS_LIFE_SCORE) {
      bonusGiven = true;
      lives += 1;
    }
  }
  const voltaSpeed = () => Math.min(9, 7.5 + 0.25 * (level - 1));
  const sentinelSpeed = (s: Sentinel) =>
    Math.min(9, 6.5 + 0.35 * (level - 1)) * s.factor * (s.stunned ? 0.5 : 1);
  const overloadTotal = () => Math.max(2, 7 - 0.5 * (level - 1)) * 1000;
  function distancesTo(col: number, row: number) {
    const key = cellIndex(col, row);
    let map = distances.get(key);
    if (!map) {
      map = distanceMap(maze.rows, [col, row]);
      distances.set(key, map);
    }
    return map;
  }
  // Posición continua (puede salir un poco por los portales).
  function position(m: Mover): [number, number] {
    if (!m.moving) return [m.col, m.row];
    return [m.col + DX[m.dir] * m.p, m.row + DY[m.dir] * m.p];
  }
  function nearestCell(m: Mover): [number, number] {
    if (!m.moving || m.p < 0.5) return [m.col, m.row];
    return step(maze.rows, m.col, m.row, m.dir) ?? [m.col, m.row];
  }
  function gap(a: Mover, b: Mover) {
    const [ax, ay] = position(a);
    const [bx, by] = position(b);
    let dx = Math.abs(ax - bx);
    dx = Math.min(dx, COLS - dx); // a través del portal
    return Math.hypot(dx, ay - by);
  }
  function reverse(m: Mover) {
    if (!m.moving) {
      m.dir = opposite(m.dir);
      return;
    }
    const next = step(maze.rows, m.col, m.row, m.dir);
    if (!next) return;
    [m.col, m.row] = next;
    m.dir = opposite(m.dir);
    m.p = 1 - m.p;
  }
  const voltaCanGo = (col: number, row: number, dir: Dir) => {
    const next = step(maze.rows, col, row, dir);
    return next !== null && !isTerminal(maze.rows, next[0], next[1]);
  };
  // Avanza `cells` celdas; `onCenter` decide en cada centro alcanzado.
  function advance(m: Mover, cells: number, onCenter: (m: Mover) => void) {
    let left = cells;
    while (left > 0 && m.moving) {
      const rest = 1 - m.p;
      if (left < rest) {
        m.p += left;
        return;
      }
      left -= rest;
      const next = step(maze.rows, m.col, m.row, m.dir);
      if (!next) {
        m.p = 0;
        m.moving = false;
        return;
      }
      [m.col, m.row] = next;
      m.p = 0;
      onCenter(m);
    }
  }
  // VOLTA en un centro: aplica la dirección pedida si puede; si no, sigue o para.
  function voltaCenter() {
    if (wanted !== null && voltaCanGo(volta.col, volta.row, wanted)) {
      volta.dir = wanted;
      wanted = null;
    }
    volta.moving = voltaCanGo(volta.col, volta.row, volta.dir);
  }
  function sentinelTarget(s: Sentinel): [number, number] {
    const [vc, vr] = nearestCell(volta);
    switch (s.kind) {
      case "rastreador":
        return [vc, vr];
      case "interceptor":
        return crossingAhead(maze.rows, vc, vr, volta.dir, INTERCEPT_REACH);
      case "patrulla": {
        const near = distancesTo(vc, vr)[cellIndex(s.col, s.row)];
        if (near <= PATROL_CHASE) s.chasing = true;
        else if (near > PATROL_GIVE_UP) s.chasing = false;
        if (s.chasing) return [vc, vr];
        const core = maze.cores[s.patrol];
        if (s.col === core[0] && s.row === core[1]) {
          s.patrol = (s.patrol + 1) % maze.cores.length;
        }
        const target = maze.cores[s.patrol];
        return [target[0], target[1]];
      }
      case "eco": {
        const index = history.length > 0 ? history[0] : cellIndex(vc, vr);
        return [index % COLS, Math.floor(index / COLS)];
      }
    }
  }
  function sentinelCenter(m: Mover) {
    const s = m as Sentinel;
    if (s.stunned) {
      s.dir = randomDirection(maze.rows, s.col, s.row, s.dir, Math.random);
    } else {
      const [tc, tr] = sentinelTarget(s);
      s.dir = chooseDirection(
        maze.rows,
        s.col,
        s.row,
        s.dir,
        distancesTo(tc, tr),
      );
    }
    s.moving = step(maze.rows, s.col, s.row, s.dir) !== null;
  }
  function sendHome(s: Sentinel, waitMs: number) {
    s.col = s.home[0];
    s.row = s.home[1];
    s.p = 0;
    s.moving = false;
    s.wait = waitMs;
    s.stunned = false;
    s.chasing = false;
    s.dir = exits(maze.rows, s.col, s.row)[0] ?? 0;
  }
  function resetActors() {
    volta.col = START[0];
    volta.row = START[1];
    volta.dir = 3; // mirando a la izquierda
    volta.p = 0;
    volta.moving = true;
    wanted = null;
    sentinels = SENTINELS.map((def, i) => {
      const s: Sentinel = {
        ...def,
        col: 0,
        row: 0,
        dir: 0,
        p: 0,
        moving: false,
        wait: 0,
        stunned: false,
        chasing: false,
        patrol: i % 4,
      };
      sendHome(s, RELEASE_MS[i]);
      return s;
    });
    overloadMs = 0;
    chain = 0;
    chipMs = 0;
    history = [];
    sampleMs = 0;
    trail = [];
  }
  function loadMaze() {
    maze = MAZES[(level - 1) % MAZES.length];
    items = new Uint8Array(COLS * ROWS);
    bitsLeft = 0;
    bitsEaten = 0;
    maze.rows.forEach((line, row) => {
      for (let col = 0; col < COLS; col++) {
        if (line[col] === ".") {
          items[cellIndex(col, row)] = 1;
          bitsLeft += 1;
        } else if (line[col] === "o") items[cellIndex(col, row)] = 2;
      }
    });
    distances = new Map();
    resetActors();
  }
  function initGame() {
    score = 0;
    lives = START_LIVES;
    level = 1;
    bonusGiven = false;
    deadMs = 0;
    clearMs = 0;
    loadMaze();
  }
  function startOverload() {
    overloadMs = overloadTotal();
    for (const s of sentinels) {
      if (s.wait >= 0 || s.stunned) continue;
      s.stunned = true;
      reverse(s);
    }
  }
  function endOverload() {
    overloadMs = 0;
    chain = 0;
    for (const s of sentinels) {
      if (!s.stunned) continue;
      s.stunned = false;
      reverse(s);
    }
  }
  function eat() {
    const [col, row] = nearestCell(volta);
    const index = cellIndex(col, row);
    const item = items[index];
    if (item === 1) {
      items[index] = 0;
      bitsLeft -= 1;
      bitsEaten += 1;
      addScore(BIT_POINTS);
      if (CHIP_AT.includes(bitsEaten)) chipMs = CHIP_MS;
      if (bitsLeft === 0) {
        addScore(CLEAR_POINTS);
        clearMs = CLEAR_MS;
      }
    } else if (item === 2) {
      items[index] = 0;
      addScore(CORE_POINTS);
      startOverload();
    }
    if (chipMs > 0) {
      const [vx, vy] = position(volta);
      if (Math.hypot(vx - START[0], vy - START[1]) < HIT) {
        chipMs = 0;
        addScore(100 * Math.min(10, level));
      }
    }
  }
  function collide() {
    for (const s of sentinels) {
      if (s.wait >= 0 || gap(volta, s) >= HIT) continue;
      if (s.stunned) {
        addScore(FORMAT_POINTS[Math.min(chain, FORMAT_POINTS.length - 1)]);
        chain += 1;
        sendHome(s, REBOOT_MS);
      } else {
        lives -= 1;
        deadMs = DEATH_MS;
        wanted = null;
        return;
      }
    }
  }
  function tick(ms: number) {
    if (deadMs > 0) {
      deadMs -= ms;
      if (deadMs > 0) return;
      deadMs = 0;
      if (lives <= 0) {
        deadMs = 1; // la chispa apagada se queda bajo el modal
        setStatus("over");
      } else {
        resetActors();
      }
      return;
    }
    if (clearMs > 0) {
      clearMs -= ms;
      if (clearMs > 0) return;
      clearMs = 0;
      level += 1;
      loadMaze();
      return;
    }
    if (overloadMs > 0) {
      overloadMs -= ms;
      if (overloadMs <= 0) endOverload();
    }
    if (chipMs > 0) chipMs = Math.max(0, chipMs - ms);
    sampleMs += ms;
    while (sampleMs >= ECO_SAMPLE_MS) {
      sampleMs -= ECO_SAMPLE_MS;
      const [vc, vr] = nearestCell(volta);
      history.push(cellIndex(vc, vr));
      if (history.length > ECO_DELAY) history.shift();
    }
    // VOLTA: marcha atrás inmediata; si está parada, arranca al pedir dirección.
    if (wanted !== null) {
      if (volta.moving && wanted === opposite(volta.dir)) {
        reverse(volta);
        wanted = null;
      } else if (!volta.moving) {
        voltaCenter();
      }
    }
    advance(volta, (voltaSpeed() * ms) / 1000, voltaCenter);
    for (const s of sentinels) {
      if (s.wait >= 0) {
        s.wait -= ms;
        if (s.wait < 0) {
          s.dir = exits(maze.rows, s.col, s.row)[0] ?? s.dir;
          s.moving = true;
        }
        continue;
      }
      if (!s.moving) sentinelCenter(s);
      advance(s, (sentinelSpeed(s) * ms) / 1000, sentinelCenter);
    }
    eat();
    if (clearMs > 0) return;
    collide();
  }
  function update(ms: number) {
    clock += ms / 1000;
    for (let left = ms; left > 0; left -= SUBSTEP_MS) {
      tick(Math.min(SUBSTEP_MS, left));
      if (status !== "playing") return;
    }
    const [vx, vy] = position(volta);
    trail.push([vx, vy]);
    if (trail.length > 6) trail.shift();
  }
  function pause() {
    if (status !== "playing") return;
    wanted = null;
    setStatus("paused");
  }
  function resume() {
    if (status !== "paused") return;
    lastTime = null; // el siguiente frame arranca con dt = 0
    setStatus("playing");
  }
  // En "paused" y "over" las teclas quedan libres (p. ej. escribir en el modal).
  function capturesKey(code: string) {
    return (
      (status === "ready" || status === "playing") &&
      (code === "Space" || code in DIRECTION_KEYS)
    );
  }
  // Compartido por teclado y botones táctiles.
  function handlePress(code: string, repeat: boolean) {
    if (status === "ready") {
      if (code === "Space" && !repeat) {
        lastTime = null;
        setStatus("playing");
      }
      return;
    }
    const dir = DIRECTION_KEYS[code];
    if (dir !== undefined && deadMs <= 0) wanted = dir;
  }
  function onKeyDown(e: KeyboardEvent) {
    if (e.code === "KeyP" || e.code === "Escape") {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (status === "playing") pause();
      else resume();
      return;
    }
    if (!capturesKey(e.code)) return;
    // Sin scroll con flechas/Espacio, y Espacio no activa el botón con foco.
    e.preventDefault();
    const focused = document.activeElement;
    if (focused instanceof HTMLElement) focused.blur();
    handlePress(e.code, e.repeat);
  }
  function onKeyUp(e: KeyboardEvent) {
    if (capturesKey(e.code)) e.preventDefault(); // Firefox activa botones en keyup
  }
  // Pausa automática. No se reanuda sola.
  function onBlur() {
    pause();
  }
  function onVisibilityChange() {
    if (document.hidden) onBlur();
  }
  // ---------- dibujo ----------
  const open = (col: number, row: number) =>
    row >= 0 &&
    row < ROWS &&
    (col < 0 || col >= COLS
      ? maze.rows[row][0] === "="
      : maze.rows[row][col] !== "#");
  function seg(path: Path2D, x1: number, y1: number, x2: number, y2: number) {
    path.moveTo(x1, y1);
    path.lineTo(x2, y2);
  }
  // Muros como doble línea de neón por el lado que da al pasillo.
  function paintWalls(target: CanvasRenderingContext2D, color: string) {
    const outer = new Path2D();
    const inner = new Path2D();
    const edge = (path: Path2D, inset: number) => {
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          if (open(col, row)) continue;
          const x = col * CELL;
          const y = row * CELL;
          const up = open(col, row - 1);
          const down = open(col, row + 1);
          const left = open(col - 1, row);
          const right = open(col + 1, row);
          const a = left ? inset : 0;
          const b = right ? CELL - inset : CELL;
          const c = up ? inset : 0;
          const d = down ? CELL - inset : CELL;
          if (up) seg(path, x + a, y + inset, x + b, y + inset);
          if (down) seg(path, x + a, y + CELL - inset, x + b, y + CELL - inset);
          if (left) seg(path, x + inset, y + c, x + inset, y + d);
          if (right)
            seg(path, x + CELL - inset, y + c, x + CELL - inset, y + d);
          // Esquinas cóncavas: muro a los dos lados y pasillo en diagonal.
          for (const [dx, dy] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ]) {
            if (open(col + dx, row) || open(col, row + dy)) continue;
            if (!open(col + dx, row + dy)) continue;
            const cx = dx < 0 ? x : x + CELL;
            const cy = dy < 0 ? y : y + CELL;
            const ix = cx - dx * inset;
            const iy = cy - dy * inset;
            path.moveTo(cx, iy);
            path.lineTo(ix, iy);
            path.lineTo(ix, cy);
          }
        }
      }
    };
    edge(outer, 3);
    edge(inner, 7);
    target.lineCap = "square";
    target.strokeStyle = color;
    target.shadowColor = color;
    target.shadowBlur = palette.wallGlow;
    target.lineWidth = 2;
    target.stroke(outer);
    target.shadowBlur = 0;
    target.globalAlpha = 0.45;
    target.lineWidth = 1.5;
    target.stroke(inner);
    target.globalAlpha = 1;
  }
  function paintMaze(target: CanvasRenderingContext2D, color: string) {
    target.fillStyle = palette.bg;
    target.fillRect(0, 0, W, H);
    paintWalls(target, color);
    // Terminales: marco del color de su centinela.
    for (const def of SENTINELS) {
      const [col, row] = def.home;
      target.strokeStyle = palette.sentinels[def.kind];
      target.globalAlpha = 0.6;
      target.lineWidth = 1.5;
      target.setLineDash([3, 3]);
      target.strokeRect(col * CELL + 2, row * CELL + 2, CELL - 4, CELL - 4);
      target.setLineDash([]);
      target.globalAlpha = 1;
    }
    // Portales: rejilla de puntos en el borde.
    target.fillStyle = color;
    for (let row = 0; row < ROWS; row++) {
      if (maze.rows[row][0] !== "=") continue;
      for (const x of [1, W - 3]) {
        for (let k = 0; k < 4; k++)
          target.fillRect(x, row * CELL + 3 + k * 4, 2, 2);
      }
    }
  }
  function drawMaze(color: string) {
    const scale = canvas.width / W;
    const key = `${maze.name}|${color}|${canvas.width}`;
    let cached = mazeCache.get(key);
    if (!cached) {
      cached = document.createElement("canvas");
      cached.width = canvas.width;
      cached.height = canvas.height;
      const target = cached.getContext("2d");
      if (!target) return paintMaze(ctx, color);
      target.setTransform(scale, 0, 0, scale, 0, 0);
      paintMaze(target, color);
      mazeCache.set(key, cached);
    }
    ctx.drawImage(cached, 0, 0, W, H);
  }
  function drawItems() {
    ctx.fillStyle = palette.bit;
    ctx.beginPath();
    for (let i = 0; i < items.length; i++) {
      if (items[i] !== 1) continue;
      const col = i % COLS;
      const row = (i - col) / COLS;
      ctx.rect(col * CELL + 8, row * CELL + 8, 4, 4);
    }
    ctx.fill();
    // Núcleos: hexágonos que giran y laten.
    const pulse = 1 + 0.18 * Math.sin(clock * 8);
    for (const [col, row] of maze.cores) {
      if (items[cellIndex(col, row)] !== 2) continue;
      polygon(col * CELL + 10, row * CELL + 10, 6 * pulse, 6, clock * 2);
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = palette.core;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = palette.core;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (chipMs > 0 && (chipMs > 2000 || Math.floor(chipMs / 150) % 2 === 0)) {
      drawChip(START[0] * CELL + 10, START[1] * CELL + 10);
    }
  }
  function polygon(
    cx: number,
    cy: number,
    r: number,
    sides: number,
    angle: number,
  ) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = angle + (i * Math.PI * 2) / sides;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
  }
  function drawChip(cx: number, cy: number) {
    ctx.fillStyle = palette.chip;
    ctx.fillRect(cx - 5, cy - 5, 10, 10);
    ctx.fillStyle = palette.bg;
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
    ctx.fillStyle = palette.chip;
    for (const o of [-3, 0, 3]) {
      ctx.fillRect(cx + o - 0.5, cy - 7, 1.5, 2);
      ctx.fillRect(cx + o - 0.5, cy + 5, 1.5, 2);
      ctx.fillRect(cx - 7, cy + o - 0.5, 2, 1.5);
      ctx.fillRect(cx + 5, cy + o - 0.5, 2, 1.5);
    }
  }
  function star(cx: number, cy: number, r: number, angle: number) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = angle + (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? r : r * 0.35;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      else ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  // Brillo para lo que se dibuje dentro. shadowBlur ignora la transformación.
  function lit(color: string, paint: () => void) {
    if (palette.glow <= 0) return paint();
    ctx.shadowColor = color;
    ctx.shadowBlur = (palette.glow * canvas.width) / W;
    paint();
    ctx.shadowBlur = 0;
  }
  // Px de pantalla: con portales, x se envuelve.
  const px = (x: number) => ((((x + 0.5) % COLS) + COLS) % COLS) * CELL;
  const py = (y: number) => y * CELL + CELL / 2;
  function drawVolta() {
    const [x, y] = position(volta);
    const cx = px(x);
    const cy = py(y);
    if (deadMs > 0) {
      // Cortocircuito: chispas que se abren y se apagan.
      const t = status === "over" ? 1 : 1 - deadMs / DEATH_MS;
      ctx.strokeStyle = palette.volta;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + t;
        ctx.moveTo(
          cx + Math.cos(a) * 4 * (1 + t * 3),
          cy + Math.sin(a) * 4 * (1 + t * 3),
        );
        ctx.lineTo(
          cx + Math.cos(a) * 8 * (1 + t * 3),
          cy + Math.sin(a) * 8 * (1 + t * 3),
        );
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    ctx.fillStyle = palette.volta;
    trail.forEach(([tx, ty], i) => {
      ctx.globalAlpha = (i + 1) / (trail.length * 4);
      const r = 3 + i * 0.5;
      ctx.beginPath();
      if (palette.hardEdges) ctx.rect(px(tx) - r, py(ty) - r, r * 2, r * 2);
      else ctx.arc(px(tx), py(ty), r, 0, Math.PI * 2);
      ctx.fill();
    });
    const angle = clock * 6;
    ctx.globalAlpha = 0.3;
    star(cx, cy, 12, angle);
    ctx.fill();
    ctx.globalAlpha = 1;
    star(cx, cy, 8, angle);
    lit(palette.volta, () => ctx.fill());
    ctx.fillStyle = palette.voltaCore;
    ctx.beginPath();
    if (palette.hardEdges) ctx.rect(cx - 2, cy - 2, 4, 4);
    else ctx.arc(cx, cy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  function sentinelShape(s: Sentinel, cx: number, cy: number) {
    ctx.beginPath();
    if (s.kind === "rastreador") {
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 8, cy + 7);
      ctx.lineTo(cx - 8, cy + 7);
      ctx.closePath();
    } else if (s.kind === "interceptor") {
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx, cy + 8);
      ctx.lineTo(cx - 8, cy);
      ctx.closePath();
    } else if (s.kind === "patrulla") {
      ctx.rect(cx - 7, cy - 7, 14, 14);
    } else if (palette.hardEdges) {
      polygon(cx, cy, 7.5, 8, Math.PI / 8);
    } else {
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    }
  }
  function drawSentinels() {
    for (const s of sentinels) {
      const [x, y] = position(s);
      const cx = px(x);
      const cy = py(y);
      const waiting = s.wait >= 0;
      let color = palette.sentinels[s.kind];
      if (s.stunned) {
        const blink =
          overloadMs < BLINK_MS && Math.floor(overloadMs / 150) % 2 === 0;
        color = blink ? palette.stunnedBlink : palette.stunned;
      }
      ctx.globalAlpha = waiting ? 0.45 : 1;
      sentinelShape(s, cx, cy);
      if (s.stunned) {
        ctx.setLineDash([3, 2]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (s.kind === "eco") {
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        lit(color, () => ctx.stroke());
      } else {
        ctx.fillStyle = color;
        ctx.globalAlpha *= 0.35;
        ctx.fill();
        ctx.globalAlpha = waiting ? 0.45 : 1;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        lit(color, () => ctx.stroke());
      }
      // Ojo de barrido.
      const sweep = Math.sin(clock * 5 + s.home[0]) * 3;
      ctx.fillStyle = s.stunned ? color : palette.eye;
      ctx.fillRect(cx + sweep - 1.5, cy - 1, 3, 3);
      ctx.globalAlpha = 1;
    }
  }
  const touchInput = window.matchMedia(TOUCH_QUERY);
  function drawReadyScreen() {
    ctx.fillStyle = palette.overlay;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = palette.title;
    ctx.font = "bold 40px monospace";
    ctx.fillText(
      touchInput.matches ? "TOCA PARA EMPEZAR" : "PULSA ESPACIO",
      W / 2,
      H / 2 - 10,
    );
    // En móvil el canvas se reduce mucho: letra mayor.
    ctx.font = touchInput.matches ? "26px monospace" : "16px monospace";
    ctx.fillStyle = palette.hint;
    ctx.fillText(
      "RECOGE LOS BITS · ESQUIVA A LOS CENTINELAS",
      W / 2,
      H / 2 + 40,
    );
    if (touchInput.matches) return;
    ctx.fillText("← ↑ → ↓  /  W A S D  MOVER", W / 2, H / 2 + 68);
    ctx.fillText("P / ESC  PAUSA", W / 2, H / 2 + 96);
  }
  function draw() {
    const flash = clearMs > 0 && Math.floor(clearMs / 180) % 2 === 0;
    const wall = palette.walls[(level - 1) % palette.walls.length];
    drawMaze(flash ? palette.flash : wall);
    drawItems();
    drawSentinels();
    drawVolta();
    if (status === "ready") drawReadyScreen();
  }
  // Lógica en 640×480; el bitmap sigue el tamaño en pantalla × devicePixelRatio.
  function resize() {
    const cssWidth = Math.min(
      canvas.clientWidth,
      (canvas.clientHeight * W) / H,
    );
    const width = Math.round(cssWidth * window.devicePixelRatio) || W;
    const height = Math.round((width * H) / W);
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width; // borra el canvas y resetea el contexto
    canvas.height = height;
    mazeCache.clear(); // generados a la escala anterior
    ctx.setTransform(width / W, 0, 0, height / H, 0, 0);
    draw();
  }
  function loop(ts: number) {
    const ms = lastTime === null ? 0 : Math.min(ts - lastTime, MAX_FRAME_MS);
    lastTime = ts;
    if (status === "playing") {
      update(ms);
      emitStats();
    }
    draw();
    frame = requestAnimationFrame(loop);
  }
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  document.addEventListener("visibilitychange", onVisibilityChange);
  initGame();
  emitStats();
  callbacks.onStatus(status);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener("resize", resize); // zoom o cambio de monitor
  resize();
  frame = requestAnimationFrame(loop);
  return {
    press(code, repeat = false) {
      if (capturesKey(code)) handlePress(code, repeat);
    },
    release() {}, // la dirección queda en cola; nada que soltar
    pause,
    resume,
    end() {
      wanted = null;
      setStatus("over");
    },
    restart() {
      initGame();
      lastTime = null;
      emitStats();
      setStatus("playing");
    },
    setSkin(skin) {
      palette = LABERINTO_PALETTES[skin];
      mazeCache.clear(); // fondo, muros y terminales cambian de color
      draw();
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    },
  };
}
