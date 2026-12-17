// Motor de Tetris. Sin React: canvas, bucle, teclado y callbacks.
// Portado de references/started-games/03-tetris/game.js.
import { TOUCH_QUERY } from "./touch";
import type { GameHandle } from "./registry";
export type TetrisStatus = "ready" | "playing" | "paused" | "over";
export type TetrisStats = {
  score: number;
  lines: number;
  level: number;
};
export type TetrisCallbacks = {
  onStats: (stats: TetrisStats) => void; // solo cuando cambia algún valor
  onStatus: (status: TetrisStatus) => void; // en cada transición
};
export type TetrisGame = GameHandle;
// Canvas lógico 4:3; el tablero (300×600) y el NEXT se dibujan dentro.
const W = 800;
const H = 600;
const COLS = 10;
const ROWS = 20;
const BLOCK = 30;
const BOARD_X = (W - COLS * BLOCK) / 2; // 250
const BOARD_Y = 0;
const NEXT_X = BOARD_X + COLS * BLOCK + 60; // 610
const NEXT_Y = 90;
const MAX_SCORE = 999999; // CHECK de la tabla scores
const MAX_FRAME_MS = 50;
const COLORS: (string | null)[] = [
  null,
  "#4dd0e1", // I - cyan
  "#ffd54f", // O - yellow
  "#ba68c8", // T - purple
  "#81c784", // S - green
  "#e57373", // Z - red
  "#90caf9", // J - pale blue
  "#ffb74d", // L - orange
  "#9e9e9e", // N - tuerca (gris metálico)
];
type Shape = number[][];
const PIECES: Shape[] = [
  [],
  [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ], // I
  [
    [2, 2],
    [2, 2],
  ], // O
  [
    [0, 3, 0],
    [3, 3, 3],
    [0, 0, 0],
  ], // T
  [
    [0, 4, 4],
    [4, 4, 0],
    [0, 0, 0],
  ], // S
  [
    [5, 5, 0],
    [0, 5, 5],
    [0, 0, 0],
  ], // Z
  [
    [6, 0, 0],
    [6, 6, 6],
    [0, 0, 0],
  ], // J
  [
    [0, 0, 7],
    [7, 7, 7],
    [0, 0, 0],
  ], // L
  [
    [8, 8, 8],
    [8, 0, 8],
    [8, 8, 8],
  ], // N (tuerca)
];
const LINE_SCORES = [0, 100, 300, 500, 800];
const KICKS = [0, -1, 1, -2, 2];
// Teclas que harían scroll o activarían un botón durante la partida.
const GAME_KEYS = [
  "Space",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyX",
];
type Piece = { type: number; shape: Shape; x: number; y: number };
function createBoard(): number[][] {
  return Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));
}
function randomPiece(): Piece {
  const type = Math.floor(Math.random() * 8) + 1;
  const shape = PIECES[type].map((row) => [...row]);
  return {
    type,
    shape,
    x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
    y: 0,
  };
}
function rotateCW(shape: Shape): Shape {
  const rows = shape.length;
  const cols = shape[0].length;
  const result: Shape = Array.from({ length: cols }, () =>
    new Array<number>(rows).fill(0),
  );
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) result[c][rows - 1 - r] = shape[r][c];
  return result;
}
export function createTetris(
  canvas: HTMLCanvasElement,
  callbacks: TetrisCallbacks,
): TetrisGame {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D no disponible");
  const ctx: CanvasRenderingContext2D = context;
  // Lógica en 800×600; el bitmap sigue el tamaño en pantalla × devicePixelRatio.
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
  let board = createBoard();
  let current: Piece = randomPiece();
  let next: Piece = randomPiece();
  let score = 0;
  let lines = 0;
  let level = 1;
  let dropInterval = 1000;
  let dropAccum = 0;
  let status: TetrisStatus = "ready";
  let sentStats: TetrisStats | null = null;
  let lastTime: number | null = null;
  let frame = 0;
  function emitStats() {
    if (
      sentStats &&
      sentStats.score === score &&
      sentStats.lines === lines &&
      sentStats.level === level
    )
      return;
    sentStats = { score, lines, level };
    callbacks.onStats(sentStats);
  }
  function setStatus(nextStatus: TetrisStatus) {
    if (status === nextStatus) return;
    status = nextStatus;
    callbacks.onStatus(nextStatus);
  }
  function addScore(points: number) {
    score = Math.min(MAX_SCORE, score + points);
  }
  function collide(shape: Shape, ox: number, oy: number) {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nx = ox + c;
        const ny = oy + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && board[ny][nx]) return true;
      }
    }
    return false;
  }
  function tryRotate() {
    const rotated = rotateCW(current.shape);
    for (const kick of KICKS) {
      if (!collide(rotated, current.x + kick, current.y)) {
        current.shape = rotated;
        current.x += kick;
        return;
      }
    }
  }
  function merge() {
    for (let r = 0; r < current.shape.length; r++)
      for (let c = 0; c < current.shape[r].length; c++)
        if (current.shape[r][c])
          board[current.y + r][current.x + c] = current.shape[r][c];
  }
  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((v) => v !== 0)) {
        board.splice(r, 1);
        board.unshift(new Array<number>(COLS).fill(0));
        cleared++;
        r++;
      }
    }
    if (cleared) {
      lines += cleared;
      addScore((LINE_SCORES[cleared] ?? 0) * level);
      level = Math.floor(lines / 10) + 1;
      dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    }
  }
  function ghostY() {
    let gy = current.y;
    while (!collide(current.shape, current.x, gy + 1)) gy++;
    return gy;
  }
  function spawn() {
    current = next;
    next = randomPiece();
    if (collide(current.shape, current.x, current.y)) setStatus("over");
  }
  function lockPiece() {
    merge();
    clearLines();
    spawn();
  }
  function hardDrop() {
    const gy = ghostY();
    addScore((gy - current.y) * 2);
    current.y = gy;
    lockPiece();
  }
  function softDrop() {
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
      addScore(1);
    } else {
      lockPiece();
    }
  }
  function initGame() {
    board = createBoard();
    score = 0;
    lines = 0;
    level = 1;
    dropInterval = 1000;
    dropAccum = 0;
    next = randomPiece();
    spawn();
  }
  function pause() {
    if (status !== "playing") return;
    setStatus("paused");
  }
  function resume() {
    if (status !== "paused") return;
    lastTime = null; // el siguiente frame arranca con dt = 0
    dropAccum = 0;
    setStatus("playing");
  }
  // En "paused" y "over" las teclas quedan libres (p. ej. escribir en el modal).
  function capturesKey(code: string) {
    return (
      (status === "ready" || status === "playing") && GAME_KEYS.includes(code)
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
    e.preventDefault();
    // Que Espacio no active el botón o enlace que tenga el foco.
    const focused = document.activeElement;
    if (focused instanceof HTMLElement) focused.blur();
    handlePress(e.code, e.repeat);
  }
  // Compartido por teclado y botones táctiles.
  function handlePress(code: string, repeat: boolean) {
    if (status === "ready") {
      if (code === "Space" && !repeat) {
        lastTime = null;
        dropAccum = 0;
        setStatus("playing");
      }
      return;
    }
    switch (code) {
      case "ArrowLeft":
        if (!collide(current.shape, current.x - 1, current.y)) current.x--;
        break;
      case "ArrowRight":
        if (!collide(current.shape, current.x + 1, current.y)) current.x++;
        break;
      case "ArrowDown":
        softDrop();
        break;
      case "ArrowUp":
      case "KeyX":
        if (!repeat) tryRotate();
        break;
      case "Space":
        if (!repeat) hardDrop();
        break;
    }
    emitStats();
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
  function drawBlock(x: number, y: number, colorIndex: number, alpha = 1) {
    if (!colorIndex) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS[colorIndex] ?? "#fff";
    ctx.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, BLOCK - 2);
    ctx.fillStyle = "rgba(255,255,255,0.12)"; // brillo superior
    ctx.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, 4);
    ctx.globalAlpha = 1;
  }
  function drawGrid() {
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 0.5;
    // Dos trazos (no uno): los cruces se componen igual que línea a línea.
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      ctx.moveTo(c * BLOCK, 0);
      ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let r = 1; r < ROWS; r++) {
      ctx.moveTo(0, r * BLOCK);
      ctx.lineTo(COLS * BLOCK, r * BLOCK);
    }
    ctx.stroke();
  }
  function drawPiece(piece: Piece, y: number, alpha = 1) {
    for (let r = 0; r < piece.shape.length; r++)
      for (let c = 0; c < piece.shape[r].length; c++)
        if (piece.shape[r][c])
          drawBlock(piece.x + c, y + r, piece.shape[r][c], alpha);
  }
  function drawBoard() {
    ctx.save();
    ctx.translate(BOARD_X, BOARD_Y);
    ctx.fillStyle = "#0b0b14";
    ctx.fillRect(0, 0, COLS * BLOCK, ROWS * BLOCK);
    drawGrid();
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) drawBlock(c, r, board[r][c]);
    if (status !== "ready") {
      drawPiece(current, ghostY(), 0.2); // fantasma
      drawPiece(current, current.y);
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      BOARD_X - 1,
      BOARD_Y + 1,
      COLS * BLOCK + 2,
      ROWS * BLOCK - 2,
    );
  }
  function drawNext() {
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "16px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("SIGUIENTE", NEXT_X, NEXT_Y - 14);
    ctx.fillStyle = "#0b0b14";
    ctx.fillRect(NEXT_X, NEXT_Y, 4 * BLOCK, 4 * BLOCK);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(NEXT_X + 0.5, NEXT_Y + 0.5, 4 * BLOCK - 1, 4 * BLOCK - 1);
    const shape = next.shape;
    const offX = Math.floor((4 - shape[0].length) / 2);
    const offY = Math.floor((4 - shape.length) / 2);
    ctx.save();
    ctx.translate(NEXT_X, NEXT_Y);
    for (let r = 0; r < shape.length; r++)
      for (let c = 0; c < shape[r].length; c++)
        drawBlock(offX + c, offY + r, shape[r][c]);
    ctx.restore();
  }
  const touchInput = window.matchMedia(TOUCH_QUERY);
  function drawReadyScreen() {
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.font = "bold 46px monospace";
    ctx.fillText(
      touchInput.matches ? "TOCA PARA EMPEZAR" : "PULSA ESPACIO",
      W / 2,
      H / 2 - 50,
    );
    ctx.font = "18px monospace";
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    if (touchInput.matches) return;
    ctx.fillText("← →  MOVER     ↑ / X  ROTAR", W / 2, H / 2 + 10);
    ctx.fillText("↓  BAJAR     ESPACIO  CAÍDA RÁPIDA", W / 2, H / 2 + 42);
    ctx.fillText("P / ESC  PAUSA", W / 2, H / 2 + 74);
  }
  function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    drawBoard();
    drawNext();
    if (status === "ready") drawReadyScreen();
  }
  function update(dt: number) {
    if (status !== "playing") return;
    dropAccum += dt * 1000;
    if (dropAccum < dropInterval) return;
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) current.y++;
    else lockPiece();
  }
  function loop(ts: number) {
    const dt =
      lastTime === null
        ? 0
        : Math.min((ts - lastTime) / 1000, MAX_FRAME_MS / 1000);
    lastTime = ts;
    update(dt);
    emitStats();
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
      setStatus("over");
    },
    restart() {
      initGame();
      lastTime = null;
      emitStats();
      setStatus("playing");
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
