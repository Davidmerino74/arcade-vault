// Motor de Arkanoid portado de references/started-games/04-arkanoid/game.js.
// Sin React ni DOM propio: recibe el canvas y expone un contrato mínimo.
import { TOUCH_QUERY } from "./touch";
import type { GameHandle } from "./registry";
import {
  EXPLOSION_DURATION,
  EXPLOSION_FRAMES,
  LEVELS,
  SPRITES,
  SPRITESHEET_URL,
  type BlockColor,
  type SpriteRect,
} from "./arkanoid-levels";
import { ARKANOID_PALETTES, type ArkanoidArt } from "./arkanoid-skins";
import { DEFAULT_SKIN } from "./skins";
export type ArkanoidStatus = "ready" | "playing" | "paused" | "over";
export type ArkanoidStats = {
  score: number;
  lives: number;
  level: number;
};
export type ArkanoidCallbacks = {
  onStats: (stats: ArkanoidStats) => void; // solo cuando cambia algún valor
  onStatus: (status: ArkanoidStatus) => void; // en cada transición
};
export type ArkanoidGame = GameHandle;
const W = 800;
const H = 600;
const PADDLE_SPEED = 400;
const PADDLE_W = 81;
const PADDLE_H = 14;
const PADDLE_Y = 560;
const BALL_SIZE = 16;
const BASE_BALL_VX = 200;
const BASE_BALL_VY = -300;
const BLOCK_W = 64;
const BLOCK_H = 24;
const BLOCKS_ORIGIN_X = (W - 10 * BLOCK_W) / 2;
const BLOCKS_ORIGIN_Y = 80;
const BLOCK_POINTS = 10;
const START_LIVES = 3;
const MAX_SCORE = 999999; // CHECK de `scores`
const MAX_FRAME_MS = 50; // evita que la pelota atraviese bloques tras un salto de dt
const GAME_KEYS = ["ArrowLeft", "ArrowRight", "Space"];
type Block = {
  x: number;
  y: number;
  w: number;
  h: number;
  color: BlockColor;
  alive: boolean;
};
type Explosion = {
  x: number;
  y: number;
  w: number;
  h: number;
  color: BlockColor;
  elapsed: number;
};
export function createArkanoid(
  canvas: HTMLCanvasElement,
  callbacks: ArkanoidCallbacks,
): ArkanoidGame {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D no disponible");
  const ctx: CanvasRenderingContext2D = context;
  let palette = ARKANOID_PALETTES[DEFAULT_SKIN];
  // Spritesheet por instancia; se dibuja solo cuando está cargado.
  const sheet = new Image();
  let sheetReady = false;
  sheet.onload = () => {
    sheetReady = true;
    invalidateLayer();
    draw();
  };
  sheet.onerror = () => console.error("No se pudo cargar el spritesheet");
  sheet.src = SPRITESHEET_URL;
  // Lógica en 800×600; el bitmap sigue el tamaño en pantalla × devicePixelRatio.
  let scale = 1; // px de bitmap por px lógico
  // Fondo, muro y bloques solo cambian al romper uno: se cachean en una capa.
  const layer = document.createElement("canvas");
  const layerCtx = layer.getContext("2d");
  let layerStale = true;
  function invalidateLayer() {
    layerStale = true;
  }
  layer.addEventListener("contextrestored", invalidateLayer);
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
    scale = width / W;
    ctx.setTransform(scale, 0, 0, height / H, 0, 0);
    invalidateLayer();
    draw();
  }
  const paddle = {
    x: (W - PADDLE_W) / 2,
    y: PADDLE_Y,
    w: PADDLE_W,
    h: PADDLE_H,
  };
  const ball = { x: 0, y: 0, w: BALL_SIZE, h: BALL_SIZE, vx: 0, vy: 0 };
  let blocks: Block[] = [];
  let explosions: Explosion[] = [];
  let score = 0;
  let lives = START_LIVES;
  let level = 1;
  let status: ArkanoidStatus = "ready";
  let sentStats: ArkanoidStats | null = null;
  let lastTime: number | null = null;
  let frame = 0;
  const keys = { ArrowLeft: false, ArrowRight: false };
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
  function setStatus(nextStatus: ArkanoidStatus) {
    if (status === nextStatus) return;
    status = nextStatus;
    callbacks.onStatus(nextStatus);
  }
  function addScore(points: number) {
    score = Math.min(MAX_SCORE, score + points);
  }
  function clearKeys() {
    keys.ArrowLeft = false;
    keys.ArrowRight = false;
  }
  function placeBall() {
    const speed = LEVELS[level - 1].speed;
    ball.x = paddle.x + (paddle.w - ball.w) / 2;
    ball.y = paddle.y - ball.h;
    ball.vx = BASE_BALL_VX * speed;
    ball.vy = BASE_BALL_VY * speed;
  }
  function loadLevel(n: number) {
    level = n;
    blocks = LEVELS[n - 1].blocks.map((b) => ({
      x: BLOCKS_ORIGIN_X + b.col * BLOCK_W,
      y: BLOCKS_ORIGIN_Y + b.row * BLOCK_H,
      w: BLOCK_W,
      h: BLOCK_H,
      color: b.color,
      alive: true,
    }));
    explosions = [];
    invalidateLayer();
    placeBall();
  }
  function initGame() {
    score = 0;
    lives = START_LIVES;
    paddle.x = (W - PADDLE_W) / 2;
    clearKeys();
    loadLevel(1);
  }
  function collides(block: Block) {
    return (
      ball.x < block.x + block.w &&
      ball.x + ball.w > block.x &&
      ball.y < block.y + block.h &&
      ball.y + ball.h > block.y
    );
  }
  function pause() {
    if (status !== "playing") return;
    clearKeys();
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
  function onKeyUp(e: KeyboardEvent) {
    handleRelease(e.code);
    // Firefox activa los botones en keyup.
    if (capturesKey(e.code)) e.preventDefault();
  }
  // Compartido por teclado y botones táctiles.
  function handlePress(code: string, repeat: boolean) {
    if (status === "ready") {
      if (code === "Space" && !repeat && sheetReady) {
        lastTime = null;
        setStatus("playing");
      }
      return;
    }
    if (code === "ArrowLeft") keys.ArrowLeft = true;
    if (code === "ArrowRight") keys.ArrowRight = true;
  }
  function handleRelease(code: string) {
    if (code === "ArrowLeft") keys.ArrowLeft = false;
    if (code === "ArrowRight") keys.ArrowRight = false;
  }
  // Ratón o dedo: la pala sigue al puntero.
  function onPointer(e: PointerEvent) {
    if (status !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    const pointerX = ((e.clientX - rect.left) * W) / rect.width;
    paddle.x = Math.max(0, Math.min(W - paddle.w, pointerX - paddle.w / 2));
  }
  // Pausa automática. No se reanuda sola.
  function onBlur() {
    pause();
  }
  function onVisibilityChange() {
    if (document.hidden) onBlur();
  }
  function sprite(
    rect: SpriteRect,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    if (!sheetReady) return;
    ctx.drawImage(sheet, rect.sx, rect.sy, rect.sw, rect.sh, x, y, w, h);
  }
  // shadowBlur no sigue la transformación del canvas: se escala a mano.
  function glow(art: ArkanoidArt, color: string) {
    if (!art.glow) return;
    ctx.shadowColor = color;
    ctx.shadowBlur = art.glow * scale; // sin getTransform(): no asigna por frame
  }
  function drawBlock(art: ArkanoidArt, block: Block) {
    const { color, stripe } = art.blocks[block.color];
    const x = block.x + 2;
    const y = block.y + 2;
    const w = block.w - 4;
    const h = block.h - 4;
    if (art.hardEdges) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      if (stripe) {
        ctx.fillStyle = palette.background;
        ctx.fillRect(x + 6, y + h / 2 - 2, w - 12, 4);
      }
      return;
    }
    // Halo con trazo translúcido: más barato que shadowBlur en 60 bloques.
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.globalAlpha = 0.3;
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.restore();
  }
  // Cuatro fragmentos que salen del centro del bloque roto.
  function drawExplosion(art: ArkanoidArt, exp: Explosion) {
    const t = Math.min(exp.elapsed / EXPLOSION_DURATION, 1);
    const size = 10 - 6 * t;
    const cx = exp.x + exp.w / 2 - size / 2;
    const cy = exp.y + exp.h / 2 - size / 2;
    ctx.fillStyle = art.blocks[exp.color].color;
    for (let i = 0; i < 4; i++) {
      const dx = i < 2 ? -1 : 1;
      const dy = i % 2 ? 1 : -1;
      ctx.fillRect(cx + dx * (10 + 22 * t), cy + dy * (4 + 10 * t), size, size);
    }
  }
  function drawArt(art: ArkanoidArt) {
    ctx.save();
    for (const exp of explosions) drawExplosion(art, exp);
    ctx.fillStyle = art.paddle;
    glow(art, art.paddle);
    ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
    ctx.fillStyle = art.ball;
    glow(art, art.ball);
    if (art.hardEdges) ctx.fillRect(ball.x, ball.y, ball.w, ball.h);
    else {
      ctx.beginPath();
      ctx.arc(
        ball.x + ball.w / 2,
        ball.y + ball.h / 2,
        ball.w / 2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
  function drawSprites() {
    for (const exp of explosions) {
      const index = Math.min(
        Math.floor((exp.elapsed / EXPLOSION_DURATION) * 4),
        3,
      );
      sprite(EXPLOSION_FRAMES[exp.color][index], exp.x, exp.y, exp.w, exp.h);
    }
    sprite(SPRITES.paddle, paddle.x, paddle.y, paddle.w, paddle.h);
    sprite(SPRITES.ball, ball.x, ball.y, ball.w, ball.h);
  }
  const touchInput = window.matchMedia(TOUCH_QUERY);
  function drawReadyScreen() {
    ctx.fillStyle = palette.overlay;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = palette.title;
    ctx.font = "bold 46px monospace";
    ctx.fillText(
      !sheetReady
        ? "CARGANDO..."
        : touchInput.matches
          ? "TOCA PARA EMPEZAR"
          : "PULSA ESPACIO",
      W / 2,
      H / 2 + 20,
    );
    ctx.font = "18px monospace";
    ctx.fillStyle = palette.hint;
    if (touchInput.matches) return;
    ctx.fillText("← →  /  RATÓN  MOVER PALETA", W / 2, H / 2 + 80);
    ctx.fillText("P / ESC  PAUSA", W / 2, H / 2 + 112);
  }
  function drawBoard() {
    if (!layerStale && layerCtx) {
      ctx.drawImage(layer, 0, 0, W, H);
      return;
    }
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, W, H);
    const { art } = palette;
    if (art) {
      ctx.fillStyle = art.wall;
      ctx.fillRect(0, 0, W, 3);
      ctx.fillRect(0, 0, 3, H);
      ctx.fillRect(W - 3, 0, 3, H);
    }
    for (const block of blocks) {
      if (!block.alive) continue;
      if (art) drawBlock(art, block);
      else
        sprite(SPRITES.blocks[block.color], block.x, block.y, block.w, block.h);
    }
    if (!layerCtx) return;
    if (layer.width !== canvas.width || layer.height !== canvas.height) {
      layer.width = canvas.width;
      layer.height = canvas.height;
    }
    layerCtx.drawImage(canvas, 0, 0); // el fondo es opaco: no hace falta limpiar
    layerStale = false;
  }
  function draw() {
    drawBoard();
    if (palette.art) drawArt(palette.art);
    else drawSprites();
    if (status === "ready") drawReadyScreen();
  }
  function update(dt: number) {
    if (status !== "playing") return;
    if (keys.ArrowLeft) paddle.x = Math.max(0, paddle.x - PADDLE_SPEED * dt);
    if (keys.ArrowRight)
      paddle.x = Math.min(W - paddle.w, paddle.x + PADDLE_SPEED * dt);
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    // Paredes izquierda, derecha y techo.
    if (ball.x <= 0) {
      ball.x = 0;
      ball.vx = Math.abs(ball.vx);
    }
    if (ball.x + ball.w >= W) {
      ball.x = W - ball.w;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y <= 0) {
      ball.y = 0;
      ball.vy = Math.abs(ball.vy);
    }
    // Paleta.
    if (
      ball.vy > 0 &&
      ball.x + ball.w > paddle.x &&
      ball.x < paddle.x + paddle.w &&
      ball.y + ball.h >= paddle.y &&
      ball.y + ball.h <= paddle.y + paddle.h + 8
    ) {
      ball.y = paddle.y - ball.h;
      ball.vy = -Math.abs(ball.vy);
    }
    // Bloques: uno por frame.
    for (const block of blocks) {
      if (!block.alive || !collides(block)) continue;
      block.alive = false;
      invalidateLayer();
      explosions.push({
        x: block.x,
        y: block.y,
        w: block.w,
        h: block.h,
        color: block.color,
        elapsed: 0,
      });
      addScore(BLOCK_POINTS);
      ball.vy = -ball.vy;
      if (blocks.every((b) => !b.alive)) {
        if (level < LEVELS.length) loadLevel(level + 1);
        else setStatus("over"); // victoria: el modal muestra la puntuación
      }
      break;
    }
    // Compactado en el sitio: filter() crearía un array en cada frame.
    let active = 0;
    for (const exp of explosions) {
      exp.elapsed += dt * 1000;
      if (exp.elapsed < EXPLOSION_DURATION) explosions[active++] = exp;
    }
    explosions.length = active;
    // Pelota perdida.
    if (status === "playing" && ball.y > H) {
      lives--;
      if (lives <= 0) {
        lives = 0;
        setStatus("over");
      } else {
        placeBall();
      }
    }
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
  canvas.addEventListener("pointerdown", onPointer);
  canvas.addEventListener("pointermove", onPointer);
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
    release: handleRelease,
    pause,
    resume,
    setSkin(skin) {
      palette = ARKANOID_PALETTES[skin];
      invalidateLayer();
      draw();
    },
    end() {
      clearKeys();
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
      sheet.onload = null;
      sheet.onerror = null;
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      canvas.removeEventListener("pointerdown", onPointer);
      canvas.removeEventListener("pointermove", onPointer);
      layer.removeEventListener("contextrestored", invalidateLayer);
    },
  };
}
