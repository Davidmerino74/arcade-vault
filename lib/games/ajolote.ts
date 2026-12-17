// SPEC 13: motor de AJOLOTE. Sin React: recibe el canvas y expone GameHandle.
// Rejilla 16×12 de 40 px; las posiciones se miden en celdas.
import {
  COLS,
  LEVELS,
  LOOP,
  MAX_WIDTH,
  MEDIAN_ROW,
  REFUGE_ROW,
  REFUGES,
  ROWS,
  START_ROW,
  type Lane,
  type LaneItem,
} from "./ajolote-levels";
import { AJOLOTE_PALETTES, type Shape } from "./ajolote-skins";
import { DEFAULT_SKIN } from "./skins";
import { TOUCH_QUERY } from "./touch";
import type { GameHandle } from "./registry";
export type AjoloteStatus = "ready" | "playing" | "paused" | "over";
export type AjoloteStats = {
  score: number;
  lives: number;
  level: number;
};
export type AjoloteCallbacks = {
  onStats: (stats: AjoloteStats) => void; // solo cuando cambia algún valor
  onStatus: (status: AjoloteStatus) => void; // en cada transición
};
const CELL = 40;
const W = COLS * CELL; // 640
const H = ROWS * CELL; // 480
const START_LIVES = 3;
const START_X = 7;
const JUMP_MS = 120;
const DEATH_MS = 700;
const MAX_FRAME_MS = 50; // evita saltarse colisiones tras un tirón
const SPEED_STEP = 1.15;
const ROW_POINTS = 10;
const REFUGE_POINTS = 50;
const SECOND_POINTS = 10;
const ROUND_POINTS = 200;
const MAX_SCORE = 999999;
// Ciclo de los lirios, en segundos: a flote → parpadeo → hundido.
const LILY_CYCLE = 4.5;
const LILY_WARN = 2.4;
const LILY_SUNK = 3;
type Direction = { dx: number; dy: number };
const UP: Direction = { dx: 0, dy: -1 };
const DOWN: Direction = { dx: 0, dy: 1 };
const LEFT: Direction = { dx: -1, dy: 0 };
const RIGHT: Direction = { dx: 1, dy: 0 };
const DIRECTION_KEYS: Record<string, Direction> = {
  ArrowUp: UP,
  KeyW: UP,
  ArrowDown: DOWN,
  KeyS: DOWN,
  ArrowLeft: LEFT,
  KeyA: LEFT,
  ArrowRight: RIGHT,
  KeyD: RIGHT,
};
type Jump = { x: number; row: number; toX: number; toRow: number; ms: number };
export function createAjolote(
  canvas: HTMLCanvasElement,
  callbacks: AjoloteCallbacks,
): GameHandle {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D no disponible");
  // `ctx` apunta un momento a otro lienzo al generar un sprite (ver `cached`).
  let ctx: CanvasRenderingContext2D = context;
  const sprites = new Map<number, HTMLCanvasElement>();
  let palette = AJOLOTE_PALETTES[DEFAULT_SKIN];
  let status: AjoloteStatus = "ready";
  let score = 0;
  let lives = START_LIVES;
  let level = 1;
  let lanes: readonly Lane[] = LEVELS[0];
  let clock = 0; // segundos de juego; mueve carriles y lirios
  let x = START_X; // borde izquierdo de la celda del ajolote
  let row = START_ROW;
  let facing: Direction = UP;
  let jump: Jump | null = null;
  let queued: Direction | null = null;
  let bestRow = START_ROW;
  let timeLeft = 0;
  let deadMs = 0; // > 0: mostrando la muerte antes de reaparecer
  let filled: boolean[] = REFUGES.map(() => false);
  let sentStats: AjoloteStats | null = null;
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
  function setStatus(nextStatus: AjoloteStatus) {
    if (status === nextStatus) return;
    status = nextStatus;
    callbacks.onStatus(nextStatus);
  }
  function addScore(points: number) {
    score = Math.min(MAX_SCORE, score + points);
  }
  const roundTime = () => Math.max(8, 15 - (level - 1));
  const laneSpeed = (lane: Lane) =>
    lane.speed * lane.dir * SPEED_STEP ** (level - 1);
  const isWater = (r: number) => r > REFUGE_ROW && r < MEDIAN_ROW;
  // Borde izquierdo de un elemento, en [-MAX_WIDTH, COLS).
  function itemX(lane: Lane, item: LaneItem) {
    const moved = item.x + laneSpeed(lane) * clock;
    return (((moved % LOOP) + LOOP) % LOOP) - MAX_WIDTH;
  }
  function lilyPhase(lane: Lane, index: number) {
    return (clock + index * 1.3 + lane.row * 0.7) % LILY_CYCLE;
  }
  function resetFrog() {
    x = START_X;
    row = START_ROW;
    bestRow = START_ROW;
    facing = UP;
    jump = null;
    queued = null;
    deadMs = 0;
    timeLeft = roundTime();
  }
  function startRound() {
    lanes = LEVELS[(level - 1) % LEVELS.length];
    filled = REFUGES.map(() => false);
    clock = 0;
    resetFrog();
  }
  function initGame() {
    score = 0;
    lives = START_LIVES;
    level = 1;
    startRound();
  }
  function die() {
    lives -= 1;
    jump = null;
    queued = null;
    deadMs = DEATH_MS;
  }
  function hitByVehicle(px: number, r: number) {
    const lane = lanes.find((l) => l.row === r);
    if (!lane || isWater(r)) return false;
    return lane.items.some((item) => {
      const left = itemX(lane, item);
      return px + 0.82 > left && px + 0.18 < left + item.width;
    });
  }
  // Carril que sostiene al ajolote en el canal, o null si cae al agua.
  function support() {
    const lane = lanes.find((l) => l.row === row);
    if (!lane) return null;
    const center = x + 0.5;
    const held = lane.items.some((item, i) => {
      if (lane.kind === "lirio" && lilyPhase(lane, i) >= LILY_SUNK)
        return false;
      const left = itemX(lane, item);
      return center >= left - 0.15 && center <= left + item.width + 0.15;
    });
    return held ? lane : null;
  }
  function reachRefuge() {
    const center = x + 0.5;
    const index = REFUGES.findIndex((c) => center >= c && center <= c + 2);
    if (index < 0 || filled[index]) {
      die();
      return;
    }
    filled[index] = true;
    addScore(REFUGE_POINTS + SECOND_POINTS * Math.floor(timeLeft));
    if (filled.every(Boolean)) {
      addScore(ROUND_POINTS);
      level += 1;
      startRound();
    } else {
      resetFrog();
    }
  }
  function land() {
    if (!jump) return;
    x = jump.toX;
    row = jump.toRow;
    jump = null;
    if (row < bestRow) {
      bestRow = row;
      addScore(ROW_POINTS);
    }
    if (row === REFUGE_ROW) reachRefuge();
    else if (!isWater(row)) x = Math.round(x); // en tierra, vuelve a la rejilla
  }
  function startJump(dir: Direction) {
    facing = dir;
    const toRow = Math.min(START_ROW, Math.max(REFUGE_ROW, row + dir.dy));
    const toX = Math.min(COLS - 1, Math.max(0, x + dir.dx));
    if (toRow === row && toX === x) return;
    jump = { x, row, toX, toRow, ms: 0 };
  }
  // Posición visible: interpolada durante el salto.
  function frogPosition() {
    if (!jump) return { px: x, py: row };
    const t = Math.min(1, jump.ms / JUMP_MS);
    return {
      px: jump.x + (jump.toX - jump.x) * t,
      py: jump.row + (jump.toRow - jump.row) * t,
    };
  }
  function update(ms: number) {
    const dt = ms / 1000;
    clock += dt;
    if (deadMs > 0) {
      deadMs -= ms;
      if (deadMs > 0) return;
      if (lives <= 0) {
        deadMs = 1; // el cadáver se queda bajo el modal
        setStatus("over");
      } else {
        resetFrog();
      }
      return;
    }
    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      die();
      return;
    }
    if (!jump && queued) {
      startJump(queued);
      queued = null;
    }
    if (jump) {
      jump.ms += ms;
      if (jump.ms >= JUMP_MS) land();
      else {
        const { px, py } = frogPosition();
        if (hitByVehicle(px, Math.round(py))) die();
        return;
      }
    }
    if (deadMs > 0) return;
    if (isWater(row)) {
      const lane = support();
      if (!lane) {
        die();
        return;
      }
      x += laneSpeed(lane) * dt; // la plataforma arrastra
      if (x + 0.5 < 0 || x + 0.5 > COLS) die();
    } else if (hitByVehicle(x, row)) {
      die();
    }
  }
  function pause() {
    if (status !== "playing") return;
    queued = null;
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
  // Compartido por teclado y botones táctiles. Una pulsación, un salto.
  function handlePress(code: string, repeat: boolean) {
    if (repeat) return;
    if (status === "ready") {
      if (code === "Space") {
        lastTime = null;
        setStatus("playing");
      }
      return;
    }
    const dir = DIRECTION_KEYS[code];
    if (dir && deadMs <= 0) queued = dir;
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
    // Firefox activa los botones en keyup.
    if (capturesKey(e.code)) e.preventDefault();
  }
  // Pausa automática. No se reanuda sola.
  function onBlur() {
    pause();
  }
  function onVisibilityChange() {
    if (document.hidden) onBlur();
  }
  function box(
    px: number,
    py: number,
    w: number,
    h: number,
    color: string,
    radius = 0,
  ) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(px, py, w, h, palette.hardEdges ? 0 : radius);
    ctx.fill();
  }
  function disc(px: number, py: number, r: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (palette.hardEdges) ctx.rect(px - r, py - r, r * 2, r * 2);
    else ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(points: number[], color: string, width: number) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = palette.hardEdges ? "square" : "round";
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 4) {
      ctx.moveTo(points[i], points[i + 1]);
      ctx.lineTo(points[i + 2], points[i + 3]);
    }
    ctx.stroke();
  }
  // Brillo para lo que se dibuje dentro. shadowBlur ignora la transformación.
  function lit(color: string, paint: () => void) {
    if (!palette.glow) return paint();
    ctx.shadowColor = color;
    ctx.shadowBlur = (palette.glow * canvas.width) / W;
    paint();
    ctx.shadowBlur = 0;
  }
  // shadowBlur es caro por frame: con brillo, la pieza se pinta una vez en un
  // lienzo aparte y después se copia. Sin brillo se dibuja directa.
  // `id`: 1 refugio, 2-3 ajolote, 11-14 trajineras, 21-23 vehículos.
  function cached(
    id: number,
    px: number,
    py: number,
    w: number,
    h: number,
    paint: () => void,
  ) {
    if (!palette.glow) return paint();
    const scale = canvas.width / W;
    let sprite = sprites.get(id);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = Math.ceil(w * scale);
      sprite.height = Math.ceil(h * scale);
      const target = sprite.getContext("2d");
      if (!target) return paint();
      target.setTransform(scale, 0, 0, scale, -px * scale, -py * scale);
      const screen = ctx;
      ctx = target;
      paint();
      ctx = screen;
      sprites.set(id, sprite);
    }
    ctx.drawImage(sprite, px, py, sprite.width / scale, sprite.height / scale);
  }
  // Contorna el trazado actual si la forma lo pide.
  function edge(shape: Shape, dashed = false) {
    if (!shape.stroke) return;
    ctx.strokeStyle = shape.stroke;
    ctx.lineWidth = 2;
    if (dashed) ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function drawBackground() {
    box(0, 0, W, H, palette.night);
    box(0, CELL, W, CELL * (MEDIAN_ROW - 1), palette.water);
    box(0, MEDIAN_ROW * CELL, W, CELL, palette.safe);
    box(0, START_ROW * CELL, W, CELL, palette.safe);
    if (palette.safeEdge) {
      for (const r of [MEDIAN_ROW, MEDIAN_ROW + 1, START_ROW]) {
        box(0, r * CELL - 1, W, 2, palette.safeEdge);
      }
    }
    // Un solo trazado para todas las ondas y otro para las marcas viales.
    ctx.strokeStyle = palette.ripple;
    ctx.lineWidth = 2;
    ctx.lineCap = palette.hardEdges ? "square" : "round";
    ctx.beginPath();
    for (let r = 1; r < MEDIAN_ROW; r++) {
      const drift = (clock * (r % 2 === 0 ? -8 : 8)) % 96;
      for (let px = -96 + drift + r * 23; px < W; px += 96) {
        ctx.moveTo(px, r * CELL + 30);
        ctx.lineTo(px + 14, r * CELL + 30);
      }
    }
    ctx.stroke();
    ctx.fillStyle = palette.lane;
    ctx.beginPath();
    for (let r = MEDIAN_ROW + 2; r < START_ROW; r++) {
      for (let px = 6; px < W; px += 52) ctx.rect(px, r * CELL, 24, 2);
    }
    ctx.fill();
  }
  function paintRefuge() {
    box(0, 0, CELL * 2 - 4, CELL - 8, palette.refuge, 8);
    lit(palette.refugeEdge, () =>
      edge({ fill: palette.refuge, stroke: palette.refugeEdge }),
    );
  }
  function drawRefuges() {
    REFUGES.forEach((col, i) => {
      ctx.save();
      ctx.translate(col * CELL + 2, 4);
      cached(1, -16, -16, CELL * 2 + 28, CELL + 24, paintRefuge);
      ctx.restore();
      if (filled[i]) drawFrog(col * CELL + CELL, CELL / 2, DOWN, false, 0.8);
    });
  }
  function drawLily(px: number, py: number, shape: Shape, sunk: boolean) {
    ctx.fillStyle = shape.fill;
    ctx.beginPath();
    ctx.moveTo(px, py);
    if (palette.hardEdges) {
      // Octógono con la muesca hacia la derecha.
      for (const [dx, dy] of [
        [19, 7],
        [9, 15],
        [-9, 15],
        [-19, 6],
        [-19, -6],
        [-9, -15],
        [9, -15],
        [19, -7],
      ]) {
        ctx.lineTo(px + dx, py + dy);
      }
    } else {
      ctx.ellipse(px, py, 19, 15, 0, 0.45, Math.PI * 2 - 0.45);
    }
    ctx.closePath();
    ctx.fill();
    edge(shape, sunk);
  }
  function drawBoat(px: number, py: number, width: number) {
    ctx.save();
    ctx.translate(px, py);
    cached(10 + width, -16, -16, width * CELL + 32, CELL + 32, () =>
      paintBoat(width),
    );
    ctx.restore();
  }
  function paintBoat(width: number) {
    const w = width * CELL;
    ctx.fillStyle = palette.boat.fill;
    ctx.beginPath();
    ctx.moveTo(2, 10);
    ctx.lineTo(w - 2, 10);
    ctx.lineTo(w - 12, 34);
    ctx.lineTo(12, 34);
    ctx.closePath();
    ctx.fill();
    lit(palette.boat.stroke ?? palette.boat.fill, () => edge(palette.boat));
    // Arco pintado, a un lado para no tapar al pasajero.
    line([8, 10, 8, 4, w - 8, 4, w - 8, 10], palette.arch, 3);
    for (let i = 0; i < width; i++) {
      disc(i * CELL + CELL / 2, 27, 3, palette.flowers[i % 3]);
    }
  }
  function drawWheels(xs: number[]) {
    for (const wx of xs) {
      disc(wx, 32, 5, palette.wheel);
      ctx.strokeStyle = palette.rim;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  function drawVehicle(lane: Lane, px: number, width: number) {
    const py = lane.row * CELL;
    const w = width * CELL;
    ctx.save();
    // Se dibuja mirando a la derecha y se refleja si va a la izquierda.
    ctx.translate(lane.dir === 1 ? px : px + w, py);
    ctx.scale(lane.dir, 1);
    cached(20 + width, -16, -16, w + 32, CELL + 32, () =>
      paintVehicle(lane, width),
    );
    ctx.restore();
  }
  function paintVehicle(lane: Lane, width: number) {
    const w = width * CELL;
    if (lane.kind === "camion") {
      lit(palette.camion, () => box(2, 8, w - 36, 22, palette.camion, 3));
      box(w - 31, 13, 28, 17, palette.cab, 5);
      box(w - 16, 16, 10, 6, palette.wheel);
      drawWheels([14, 36, w - 16]);
    } else if (lane.kind === "combi") {
      lit(palette.combi, () => box(3, 9, w - 6, 21, palette.combi, 6));
      for (const wx of [10, 30, 50]) box(wx, 13, 14, 8, palette.wheel, 2);
      drawWheels([18, w - 18]);
    } else {
      lit(palette.triciclo, () => box(20, 17, 16, 13, palette.triciclo, 3));
      line([8, 30, 16, 14, 16, 14, 26, 30], palette.triciclo, 3);
      disc(16, 10, 5, palette.rider);
      drawWheels([9, 30]);
    }
  }
  function drawLanes() {
    for (const lane of lanes) {
      lane.items.forEach((item, i) => {
        const px = itemX(lane, item) * CELL;
        const py = lane.row * CELL;
        if (lane.kind === "trajinera") {
          drawBoat(px, py, item.width);
        } else if (lane.kind === "lirio") {
          const phase = lilyPhase(lane, i);
          const blink = phase >= LILY_WARN && Math.floor(phase * 10) % 2 === 0;
          const sunk = phase >= LILY_SUNK || blink;
          const shape = sunk ? palette.lilySunk : palette.lily;
          for (let c = 0; c < item.width; c++) {
            drawLily(px + c * CELL + CELL / 2, py + CELL / 2, shape, sunk);
          }
        } else {
          drawVehicle(lane, px, item.width);
        }
      });
    }
  }
  // Ajolote centrado en (cx, cy) y orientado hacia `dir`.
  function drawFrog(
    cx: number,
    cy: number,
    dir: Direction,
    jumping: boolean,
    size = 1,
  ) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(dir.dx, -dir.dy));
    ctx.scale(size, size);
    cached(jumping ? 3 : 2, -36, -36, 72, 72, () => paintFrog(jumping));
    ctx.restore();
  }
  function paintFrog(jumping: boolean) {
    const reach = jumping ? 15 : 11;
    // `grow` engorda cada pieza: sirve para pintar primero la silueta.
    const body = (skin: string, gills: string, grow: number) => {
      line([0, 8, 0, 14, 0, 14, 7, 17], skin, 6 + grow * 2); // cola
      line(
        [-4, 1, -reach, 5, 4, 1, reach, 5, -4, 9, -reach, 13, 4, 9, reach, 13],
        skin,
        3 + grow * 2,
      );
      box(-7 - grow, -4 - grow, 14 + grow * 2, 18 + grow * 2, skin, 7);
      line(
        [
          -7, -13, -16, -18, -8, -9, -18, -9, -7, -5, -15, -1, 7, -13, 16, -18,
          8, -9, 18, -9, 7, -5, 15, -1,
        ],
        gills,
        3 + grow * 2,
      );
      box(-11 - grow, -17 - grow, 22 + grow * 2, 16 + grow * 2, skin, 8);
    };
    const { outline } = palette;
    if (outline) lit(palette.skin, () => body(outline, outline, 2)); // halo + borde
    body(palette.skin, palette.gills, 0);
    disc(-5, -11, 2, palette.eye);
    disc(5, -11, 2, palette.eye);
  }
  function drawActor() {
    const { px, py } = frogPosition();
    const cx = px * CELL + CELL / 2;
    const cy = py * CELL + CELL / 2;
    if (deadMs <= 0) {
      drawFrog(cx, cy, facing, jump !== null);
      return;
    }
    lit(palette.death, () =>
      line(
        [
          cx - 13,
          cy - 13,
          cx + 13,
          cy + 13,
          cx + 13,
          cy - 13,
          cx - 13,
          cy + 13,
        ],
        palette.death,
        5,
      ),
    );
  }
  function drawTimeBar() {
    const ratio = timeLeft / roundTime();
    const color = ratio > 0.3 ? palette.timeOk : palette.timeLow;
    box(0, H - 5, W * ratio, 5, color);
  }
  const touchInput = window.matchMedia(TOUCH_QUERY);
  function drawReadyScreen() {
    box(0, 0, W, H, palette.overlay);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = palette.title;
    ctx.font = "bold 40px monospace";
    lit(palette.title, () =>
      ctx.fillText(
        touchInput.matches ? "TOCA PARA EMPEZAR" : "PULSA ESPACIO",
        W / 2,
        H / 2 - 10,
      ),
    );
    // En móvil el canvas se reduce a menos de la mitad: letra mayor.
    ctx.font = touchInput.matches ? "28px monospace" : "16px monospace";
    ctx.fillStyle = palette.hint;
    ctx.fillText("LLENA LOS 4 REFUGIOS", W / 2, H / 2 + 40);
    if (touchInput.matches) return;
    ctx.fillText("← ↑ → ↓  /  W A S D  SALTAR", W / 2, H / 2 + 68);
    ctx.fillText("P / ESC  PAUSA", W / 2, H / 2 + 96);
  }
  function draw() {
    drawBackground();
    drawRefuges();
    drawLanes();
    drawActor();
    drawTimeBar();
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
    sprites.clear(); // generados a la escala anterior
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
    release() {}, // sin estado mantenido
    pause,
    resume,
    end() {
      queued = null;
      setStatus("over");
    },
    restart() {
      initGame();
      lastTime = null;
      emitStats();
      setStatus("playing");
    },
    setSkin(skin) {
      palette = AJOLOTE_PALETTES[skin];
      sprites.clear();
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
