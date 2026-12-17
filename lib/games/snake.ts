// Motor de Snake creado desde cero. Sin React ni DOM propio: recibe el canvas
// y expone un contrato mínimo. Rejilla 20×15 de 32 px, muros letales, sin vidas.
import { TOUCH_QUERY } from "./touch";
import type { GameHandle } from "./registry";
import { DEFAULT_SKIN, type SkinId } from "./skins";
import { SNAKE_PALETTES } from "./snake-skins";
import { FRUITS, FRUITS_SRC, tintSprite } from "./snake-sprites";
export type SnakeStatus = "ready" | "playing" | "paused" | "over";
export type SnakeStats = {
  score: number;
  level: number;
  length: number;
};
export type SnakeCallbacks = {
  onStats: (stats: SnakeStats) => void; // solo cuando cambia algún valor
  onStatus: (status: SnakeStatus) => void; // en cada transición
};
export type SnakeGame = GameHandle;
const COLS = 20;
const ROWS = 15;
const CELL = 32;
const W = COLS * CELL; // 640
const H = ROWS * CELL; // 480
const START_LENGTH = 3;
const FRUIT_POINTS = 10;
const FRUIT_HEIGHT = 28;
const FRUITS_PER_LEVEL = 5;
const MAX_LEVEL = 8;
const BASE_INTERVAL = 140; // ms por paso en nivel 1
const MIN_INTERVAL = 70;
const MAX_QUEUED_TURNS = 2;
const MAX_FRAME_MS = 100; // evita pasos en ráfaga tras una pausa o pestaña oculta
type Cell = { x: number; y: number };
type Direction = { dx: number; dy: number };
const RIGHT: Direction = { dx: 1, dy: 0 };
const LEFT: Direction = { dx: -1, dy: 0 };
const UP: Direction = { dx: 0, dy: -1 };
const DOWN: Direction = { dx: 0, dy: 1 };
const DIRECTION_KEYS: Record<string, Direction> = {
  ArrowRight: RIGHT,
  KeyD: RIGHT,
  ArrowLeft: LEFT,
  KeyA: LEFT,
  ArrowUp: UP,
  KeyW: UP,
  ArrowDown: DOWN,
  KeyS: DOWN,
};
function sameDirection(a: Direction, b: Direction) {
  return a.dx === b.dx && a.dy === b.dy;
}
function oppositeDirection(a: Direction, b: Direction) {
  return a.dx === -b.dx && a.dy === -b.dy;
}
export function createSnake(
  canvas: HTMLCanvasElement,
  callbacks: SnakeCallbacks,
): SnakeGame {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D no disponible");
  const ctx: CanvasRenderingContext2D = context;
  let skin: SkinId = DEFAULT_SKIN;
  let palette = SNAKE_PALETTES[skin];
  // Frutas teñidas, generadas una vez por skin y recorte.
  const tinted = new Map<string, ReturnType<typeof tintSprite>>();
  // Spritesheet por instancia. Si no carga, las frutas se dibujan como círculos.
  const sheet = new Image();
  let sheetReady = false;
  let sheetFailed = false;
  sheet.onload = () => {
    sheetReady = true;
    draw();
  };
  sheet.onerror = () => {
    sheetFailed = true;
    console.error("No se pudo cargar el spritesheet de frutas");
    draw();
  };
  sheet.src = FRUITS_SRC;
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
    ctx.setTransform(width / W, 0, 0, height / H, 0, 0);
    draw();
  }
  let snake: Cell[] = []; // snake[0] es la cabeza
  let lastDir: Direction = RIGHT; // última dirección aplicada en un paso
  let turnQueue: Direction[] = [];
  let fruit: Cell = { x: 0, y: 0 };
  let fruitSprite = 0;
  let score = 0;
  let level = 1;
  let status: SnakeStatus = "ready";
  let sentStats: SnakeStats | null = null;
  let lastTime: number | null = null;
  let accumulator = 0;
  let frame = 0;
  let dirty = true; // la escena solo cambia al avanzar o cambiar de estado
  function emitStats() {
    if (
      sentStats &&
      sentStats.score === score &&
      sentStats.level === level &&
      sentStats.length === snake.length
    )
      return;
    sentStats = { score, level, length: snake.length };
    callbacks.onStats(sentStats);
  }
  function setStatus(nextStatus: SnakeStatus) {
    if (status === nextStatus) return;
    status = nextStatus;
    dirty = true;
    callbacks.onStatus(nextStatus);
  }
  function stepInterval() {
    return Math.max(MIN_INTERVAL, BASE_INTERVAL - 10 * (level - 1));
  }
  // Elige entre las celdas libres; devuelve false si el tablero está lleno.
  function placeFruit() {
    const occupied = new Set(snake.map((c) => c.y * COLS + c.x));
    const free: number[] = [];
    for (let i = 0; i < COLS * ROWS; i++) {
      if (!occupied.has(i)) free.push(i);
    }
    if (free.length === 0) return false;
    const pick = free[Math.floor(Math.random() * free.length)];
    fruit = { x: pick % COLS, y: Math.floor(pick / COLS) };
    // Sprite aleatorio distinto del anterior.
    let next = Math.floor(Math.random() * FRUITS.length);
    if (next === fruitSprite) next = (next + 1) % FRUITS.length;
    fruitSprite = next;
    return true;
  }
  function initGame() {
    snake = [
      { x: 5, y: 7 },
      { x: 4, y: 7 },
      { x: 3, y: 7 },
    ];
    lastDir = RIGHT;
    turnQueue = [];
    score = 0;
    level = 1;
    accumulator = 0;
    fruitSprite = -1;
    placeFruit();
  }
  function enqueueTurn(dir: Direction) {
    if (turnQueue.length >= MAX_QUEUED_TURNS) return;
    // Se valida contra el último giro pendiente (o el aplicado si no hay).
    const reference = turnQueue.length
      ? turnQueue[turnQueue.length - 1]
      : lastDir;
    if (sameDirection(dir, reference) || oppositeDirection(dir, reference))
      return;
    turnQueue.push(dir);
  }
  function step() {
    const dir = turnQueue.shift() ?? lastDir;
    lastDir = dir;
    const head = snake[0];
    const next = { x: head.x + dir.dx, y: head.y + dir.dy };
    if (next.x < 0 || next.x >= COLS || next.y < 0 || next.y >= ROWS) {
      setStatus("over");
      return;
    }
    const eats = next.x === fruit.x && next.y === fruit.y;
    // La cola se retira en este mismo paso (salvo al comer), así que no cuenta.
    const body = eats ? snake : snake.slice(0, -1);
    if (body.some((c) => c.x === next.x && c.y === next.y)) {
      setStatus("over");
      return;
    }
    snake.unshift(next);
    if (!eats) {
      snake.pop();
      return;
    }
    score += FRUIT_POINTS;
    level = Math.min(
      MAX_LEVEL,
      1 + Math.floor((snake.length - START_LENGTH) / FRUITS_PER_LEVEL),
    );
    if (!placeFruit()) setStatus("over"); // victoria: tablero lleno
  }
  function pause() {
    if (status !== "playing") return;
    turnQueue = [];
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
  // Compartido por teclado y botones táctiles.
  function handlePress(code: string, repeat: boolean) {
    if (status === "ready") {
      if (code === "Space" && !repeat) {
        lastTime = null;
        accumulator = 0;
        setStatus("playing");
      }
      return;
    }
    const dir = DIRECTION_KEYS[code];
    if (dir) enqueueTurn(dir);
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
  // shadowBlur no sigue la transformación: se escala a px del bitmap.
  function setGlow(color: string) {
    ctx.shadowColor = color;
    ctx.shadowBlur = palette.glow * (canvas.width / W);
  }
  function drawFruit() {
    const cx = fruit.x * CELL + CELL / 2;
    const cy = fruit.y * CELL + CELL / 2;
    const style = palette.fruit;
    if (sheetReady) {
      const s = FRUITS[fruitSprite];
      const h = FRUIT_HEIGHT;
      const w = (s.w * h) / s.h; // conserva la proporción
      ctx.imageSmoothingEnabled = false;
      if (style.kind === "original") {
        ctx.drawImage(sheet, s.x, s.y, s.w, s.h, cx - w / 2, cy - h / 2, w, h);
        return;
      }
      const key = `${skin}:${fruitSprite}`;
      let variant = tinted.get(key);
      if (!variant) {
        variant = tintSprite(sheet, s, style);
        tinted.set(key, variant);
      }
      const scale = h / s.h;
      const dw = variant.canvas.width * scale;
      const dh = variant.canvas.height * scale;
      if (style.kind === "outline") setGlow(style.color);
      ctx.drawImage(variant.canvas, cx - dw / 2, cy - dh / 2, dw, dh);
      ctx.shadowBlur = 0;
    } else if (sheetFailed) {
      const colors = palette.fruitFallback;
      ctx.fillStyle = colors[fruitSprite % colors.length];
      ctx.beginPath();
      ctx.arc(cx, cy, CELL * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function drawSnake() {
    const inset = 2;
    const size = CELL - inset * 2;
    const { bodyStroke } = palette;
    for (let i = snake.length - 1; i >= 1; i--) {
      const c = snake[i];
      ctx.fillStyle = palette.body[i % 2];
      ctx.fillRect(c.x * CELL + inset, c.y * CELL + inset, size, size);
    }
    if (bodyStroke) {
      // Un solo trazo para todo el cuerpo: el brillo cuesta una pasada.
      ctx.beginPath();
      for (let i = 1; i < snake.length; i++) {
        const c = snake[i];
        ctx.rect(
          c.x * CELL + inset + 1,
          c.y * CELL + inset + 1,
          size - 2,
          size - 2,
        );
      }
      ctx.strokeStyle = bodyStroke;
      ctx.lineWidth = 2;
      setGlow(bodyStroke);
      ctx.stroke();
    }
    const head = snake[0];
    ctx.fillStyle = palette.head;
    setGlow(palette.head);
    ctx.fillRect(head.x * CELL + inset, head.y * CELL + inset, size, size);
    ctx.shadowBlur = 0;
    // Ojos en la cabeza, orientados según la última dirección.
    const hx = head.x * CELL + CELL / 2;
    const hy = head.y * CELL + CELL / 2;
    const fx = lastDir.dx * 6; // desplazamiento hacia delante
    const fy = lastDir.dy * 6;
    const sx = Math.abs(lastDir.dy) * 6; // separación lateral
    const sy = Math.abs(lastDir.dx) * 6;
    ctx.fillStyle = palette.eye;
    for (const sign of [-1, 1]) {
      const ex = hx + fx + sign * sx;
      const ey = hy + fy + sign * sy;
      if (palette.hardEdges) {
        ctx.fillRect(ex - 3, ey - 3, 6, 6);
        continue;
      }
      ctx.beginPath();
      ctx.arc(ex, ey, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function drawWalls() {
    if (!palette.wall) return;
    ctx.strokeStyle = palette.wall;
    ctx.lineWidth = 2; // cabe en el margen de las celdas del borde
    ctx.lineJoin = palette.hardEdges ? "miter" : "round";
    setGlow(palette.wall);
    ctx.strokeRect(1, 1, W - 2, H - 2);
    ctx.shadowBlur = 0;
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
    ctx.font = "16px monospace";
    ctx.fillStyle = palette.hint;
    if (touchInput.matches) return;
    ctx.fillText("← ↑ → ↓  /  W A S D  MOVER", W / 2, H / 2 + 44);
    ctx.fillText("P / ESC  PAUSA", W / 2, H / 2 + 72);
  }
  function draw() {
    dirty = false;
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, W, H);
    // Damero sutil.
    if (palette.checker) {
      ctx.fillStyle = palette.checker;
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if ((x + y) % 2 === 0) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }
    }
    drawWalls();
    drawFruit();
    drawSnake();
    if (status === "ready") drawReadyScreen();
  }
  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min(ts - lastTime, MAX_FRAME_MS);
    lastTime = ts;
    if (status === "playing") {
      accumulator += dt;
      while (status === "playing" && accumulator >= stepInterval()) {
        accumulator -= stepInterval();
        step();
        dirty = true;
      }
      emitStats();
    }
    if (dirty) draw();
    frame = requestAnimationFrame(loop);
  }
  // Sin repintado continuo: hay que avisar de lo que invalida el bitmap.
  function onContextRestored() {
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    draw();
  }
  canvas.addEventListener("contextrestored", onContextRestored);
  touchInput.addEventListener("change", draw); // texto de la pantalla de inicio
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
    setSkin(next) {
      if (next === skin) return;
      skin = next;
      palette = SNAKE_PALETTES[next];
      draw();
    },
    end() {
      turnQueue = [];
      setStatus("over");
    },
    restart() {
      initGame();
      lastTime = null;
      dirty = true;
      emitStats();
      setStatus("playing");
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("contextrestored", onContextRestored);
      touchInput.removeEventListener("change", draw);
      sheet.onload = null;
      sheet.onerror = null;
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    },
  };
}
