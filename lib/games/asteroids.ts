// Motor de Asteroids. Sin React: canvas, bucle, teclado y callbacks.
// Portado de references/started-games/02-asteroids/game.js.
import { TOUCH_QUERY } from "./touch";
import type { GameHandle } from "./registry";
import { ASTEROIDS_PALETTES, type AsteroidsPalette } from "./asteroids-skins";
import { DEFAULT_SKIN } from "./skins";
export type AsteroidsStatus = "ready" | "playing" | "paused" | "over";
export type AsteroidsStats = {
  score: number;
  lives: number;
  level: number;
};
export type AsteroidsCallbacks = {
  onStats: (stats: AsteroidsStats) => void; // solo cuando cambia algún valor
  onStatus: (status: AsteroidsStatus) => void; // en cada transición
};
export type AsteroidsGame = GameHandle;
const W = 800;
const H = 600;
const POWERUP_DROP_CHANCE = 0.15;
const POWERUP_DURATION = 5;
const POWERUP_TTL = 12;
const TRIPLE_SPREAD = 0.18;
const RESPAWN_DELAY = 2;
const SAFE_DIST = 130;
// Teclas que harían scroll o activarían un botón durante la partida.
const GAME_KEYS = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
const RADII = [0, 16, 30, 50]; // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32]; // velocidad base por tamaño
const POINTS = [0, 100, 50, 20]; // puntos por tamaño
type Point = { x: number; y: number };
type Keys = Record<string, boolean>;
// shadowBlur no sigue la transformación del canvas: se escala a mano.
// `scale` llega desde draw(): getTransform() crea una DOMMatrix en cada llamada.
function glow(
  ctx: CanvasRenderingContext2D,
  palette: AsteroidsPalette,
  color: string,
  scale: number,
) {
  if (!palette.glow) return;
  ctx.shadowColor = color;
  ctx.shadowBlur = palette.glow * scale;
}
const wrap = (v: number, max: number) => ((v % max) + max) % max;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));
class Bullet {
  vx: number;
  vy: number;
  ttl = 1.1;
  radius = 2;
  dead = false;
  constructor(
    public x: number,
    public y: number,
    angle: number,
  ) {
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
  }
  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
  draw(
    ctx: CanvasRenderingContext2D,
    palette: AsteroidsPalette,
    scale: number,
  ) {
    ctx.save();
    ctx.fillStyle = palette.bullet;
    glow(ctx, palette, palette.bullet, scale);
    ctx.beginPath();
    const r = this.radius;
    if (palette.hardEdges) ctx.rect(this.x - r, this.y - r, r * 2, r * 2);
    else ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
class Asteroid {
  radius: number;
  vx: number;
  vy: number;
  rotSpeed: number;
  rot: number;
  verts: [number, number][] = [];
  dead = false;
  constructor(
    public x: number,
    public y: number,
    public size = 3,
  ) {
    this.radius = RADII[size];
    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);
    // Polígono irregular
    const n = randInt(8, 13);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }
  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }
  split(): Asteroid[] {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }
  draw(
    ctx: CanvasRenderingContext2D,
    palette: AsteroidsPalette,
    scale: number,
  ) {
    ctx.save();
    glow(ctx, palette, palette.asteroid, scale);
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = palette.asteroid;
    ctx.lineWidth = 1.5 * palette.lineScale;
    ctx.lineJoin = palette.hardEdges ? "miter" : "round";
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}
class PowerUp {
  vx: number;
  vy: number;
  radius = 12;
  ttl = POWERUP_TTL;
  dead = false;
  constructor(
    public x: number,
    public y: number,
  ) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }
  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
  draw(
    ctx: CanvasRenderingContext2D,
    palette: AsteroidsPalette,
    scale: number,
  ) {
    if (this.ttl < 2 && Math.floor(this.ttl * 8) % 2 === 0) return;
    // El pulso depende del ttl para que se congele en pausa.
    const pulse = 0.85 + Math.sin((this.ttl * 1000) / 150) * 0.15;
    ctx.save();
    glow(ctx, palette, palette.powerUp, scale);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = palette.powerUp;
    ctx.lineWidth = 2 * palette.lineScale;
    const r = this.radius * pulse;
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    ctx.fillStyle = palette.powerUp;
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("3x", this.x, this.y);
    ctx.restore();
  }
}
class Ship {
  x = W / 2;
  y = H / 2;
  angle = -Math.PI / 2;
  vx = 0;
  vy = 0;
  radius = 12;
  thrusting = false;
  invincible = 3;
  shootCooldown = 0;
  tripleShot = 0;
  dead = false;
  // No toca tripleShot: sobrevive a la reaparición y al cambio de nivel.
  reset() {
    this.x = W / 2;
    this.y = H / 2;
    this.angle = -Math.PI / 2;
    this.vx = 0;
    this.vy = 0;
    this.thrusting = false;
    this.invincible = 3;
    this.shootCooldown = 0;
    this.dead = false;
  }
  update(dt: number, keys: Keys) {
    if (this.dead) return;
    if (this.invincible > 0) this.invincible -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.tripleShot > 0) this.tripleShot -= dt;
    const ROT = 3.5; // rad/s
    const THRUST = 260; // px/s²
    const DRAG = 0.987;
    if (keys.ArrowLeft) this.angle -= ROT * dt;
    if (keys.ArrowRight) this.angle += ROT * dt;
    this.thrusting = !!keys.ArrowUp;
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }
    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }
  tryShoot(): Bullet[] {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleShot > 0) {
      return [
        new Bullet(ox, oy, this.angle - TRIPLE_SPREAD),
        new Bullet(ox, oy, this.angle),
        new Bullet(ox, oy, this.angle + TRIPLE_SPREAD),
      ];
    }
    return [new Bullet(ox, oy, this.angle)];
  }
  draw(
    ctx: CanvasRenderingContext2D,
    palette: AsteroidsPalette,
    scale: number,
  ) {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0)
      return;
    ctx.save();
    glow(ctx, palette, palette.ship, scale);
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = palette.ship;
    ctx.lineWidth = 1.5 * palette.lineScale;
    ctx.lineJoin = palette.hardEdges ? "miter" : "round";
    // Silueta clásica: triángulo con muesca trasera
    ctx.beginPath();
    ctx.moveTo(20, 0); // nariz
    ctx.lineTo(-12, -9); // ala izquierda
    ctx.lineTo(-7, 0); // muesca trasera
    ctx.lineTo(-12, 9); // ala derecha
    ctx.closePath();
    ctx.stroke();
    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8, 4);
      ctx.strokeStyle = palette.flame;
      glow(ctx, palette, palette.flame, scale);
      ctx.stroke();
    }
    ctx.restore();
  }
}
class Particle {
  vx: number;
  vy: number;
  life: number;
  ttl: number;
  dead = false;
  constructor(
    public x: number,
    public y: number,
  ) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl = this.life;
  }
  update(dt: number) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
  draw(ctx: CanvasRenderingContext2D, palette: AsteroidsPalette) {
    ctx.save();
    ctx.globalAlpha = Math.max(this.ttl / this.life, 0);
    if (palette.hardEdges) {
      ctx.fillStyle = palette.particle;
      ctx.fillRect(this.x - 1.5, this.y - 1.5, 3, 3);
    } else {
      ctx.strokeStyle = palette.particle;
      ctx.lineWidth = palette.lineScale;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
      ctx.stroke();
    }
    ctx.restore();
  }
}
// Compacta en el sitio: filter() crearía un array nuevo en cada frame.
function prune(list: { dead: boolean }[]) {
  let n = 0;
  for (const item of list) if (!item.dead) list[n++] = item;
  list.length = n;
}
export function createAsteroids(
  canvas: HTMLCanvasElement,
  callbacks: AsteroidsCallbacks,
): AsteroidsGame {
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
  let palette = ASTEROIDS_PALETTES[DEFAULT_SKIN];
  let keys: Keys = {};
  let justPressed: Keys = {};
  let ship = new Ship();
  let bullets: Bullet[] = [];
  let asteroids: Asteroid[] = [];
  let particles: Particle[] = [];
  const fragments: Asteroid[] = []; // se reutiliza en cada frame
  let powerUps: PowerUp[] = [];
  let score = 0;
  let lives = 3;
  let level = 1;
  let status: AsteroidsStatus = "ready";
  let deadTimer = 0; // > 0 mientras se espera la reaparición
  let powerUpSpawned = false;
  let killsSinceSpawn = 0;
  let sentStats: AsteroidsStats | null = null;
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
  function setStatus(next: AsteroidsStatus) {
    if (status === next) return;
    status = next;
    callbacks.onStatus(next);
  }
  function clearInput() {
    keys = {};
    justPressed = {};
  }
  function pressed(code: string) {
    const val = justPressed[code];
    justPressed[code] = false;
    return val;
  }
  function pause() {
    if (status !== "playing") return;
    clearInput();
    setStatus("paused");
  }
  function resume() {
    if (status !== "paused") return;
    clearInput();
    lastTime = null;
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
    if (capturesKey(e.code)) {
      e.preventDefault();
      // Que Espacio no active el botón o enlace que tenga el foco.
      const focused = document.activeElement;
      if (focused instanceof HTMLElement) focused.blur();
    }
    handlePress(e.code);
  }
  function onKeyUp(e: KeyboardEvent) {
    // Firefox activa los botones en keyup.
    if (capturesKey(e.code)) e.preventDefault();
    handleRelease(e.code);
  }
  // Compartido por teclado y botones táctiles.
  function handlePress(code: string) {
    if (!keys[code]) justPressed[code] = true;
    keys[code] = true;
  }
  function handleRelease(code: string) {
    keys[code] = false;
  }
  // Pausa automática. No se reanuda sola.
  function onBlur() {
    clearInput(); // también en "ready", donde pause() no hace nada
    pause();
  }
  function onVisibilityChange() {
    if (document.hidden) onBlur();
  }
  function spawnAsteroids(count: number) {
    for (let i = 0; i < count; i++) {
      let x: number;
      let y: number;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
      asteroids.push(new Asteroid(x, y, 3));
    }
  }
  function initGame() {
    ship = new Ship();
    bullets = [];
    asteroids = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
    deadTimer = 0;
    score = 0;
    lives = 3;
    level = 1;
    spawnAsteroids(4);
  }
  function nextLevel() {
    level++;
    bullets = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
    deadTimer = 0;
    ship.reset();
    spawnAsteroids(3 + level);
  }
  function explode(x: number, y: number, count = 8) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
  }
  function killShip() {
    explode(ship.x, ship.y, 14);
    ship.dead = true;
    lives--;
    if (lives <= 0) setStatus("over");
    else deadTimer = RESPAWN_DELAY;
  }
  function updateParticles(dt: number) {
    particles.forEach((p) => p.update(dt));
    prune(particles);
  }
  function update(dt: number) {
    if (status === "ready") {
      if (pressed("Space")) setStatus("playing");
      return;
    }
    if (status === "paused") return;
    if (status === "over") {
      updateParticles(dt);
      return;
    }
    if (deadTimer > 0) {
      deadTimer -= dt;
      updateParticles(dt);
      asteroids.forEach((a) => a.update(dt));
      if (deadTimer <= 0) ship.reset();
      return;
    }
    if (pressed("Space")) bullets.push(...ship.tryShoot());
    ship.update(dt, keys);
    bullets.forEach((b) => b.update(dt));
    asteroids.forEach((a) => a.update(dt));
    updateParticles(dt);
    powerUps.forEach((p) => p.update(dt));
    prune(bullets);
    prune(powerUps);
    for (const p of powerUps) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        ship.tripleShot = POWERUP_DURATION;
      }
    }
    // Bala vs asteroide
    fragments.length = 0;
    for (const b of bullets) {
      for (const a of asteroids) {
        if (!a.dead && !b.dead && dist(b, a) < a.radius) {
          b.dead = true;
          a.dead = true;
          score += POINTS[a.size];
          explode(a.x, a.y, a.size * 5);
          fragments.push(...a.split());
          if (!powerUpSpawned) {
            killsSinceSpawn++;
            const guaranteed = killsSinceSpawn >= 5;
            if (guaranteed || Math.random() < POWERUP_DROP_CHANCE) {
              powerUps.push(new PowerUp(a.x, a.y));
              powerUpSpawned = true;
            }
          }
        }
      }
    }
    prune(asteroids);
    for (const a of fragments) asteroids.push(a);
    prune(bullets);
    // Nave vs asteroide
    if (ship.invincible <= 0) {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          killShip();
          break;
        }
      }
    }
    // Nivel completado
    if (asteroids.length === 0) nextLevel();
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
      touchInput.matches ? "TOCA PARA EMPEZAR" : "PULSA ESPACIO",
      W / 2,
      H / 2 - 40,
    );
    ctx.font = "18px monospace";
    ctx.fillStyle = palette.hint;
    if (touchInput.matches) return;
    ctx.fillText("← →  ROTAR     ↑  PROPULSAR", W / 2, H / 2 + 20);
    ctx.fillText("ESPACIO  DISPARAR     P / ESC  PAUSA", W / 2, H / 2 + 52);
  }
  function draw() {
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, W, H);
    const scale = canvas.width / W;
    particles.forEach((p) => p.draw(ctx, palette));
    asteroids.forEach((a) => a.draw(ctx, palette, scale));
    powerUps.forEach((p) => p.draw(ctx, palette, scale));
    bullets.forEach((b) => b.draw(ctx, palette, scale));
    if (status === "ready") {
      drawReadyScreen();
      return;
    }
    ship.draw(ctx, palette, scale);
    if (ship.tripleShot > 0) {
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = palette.powerUp;
      ctx.font = "15px monospace";
      ctx.fillText(`3x  ${ship.tripleShot.toFixed(1)}s`, 14, 26);
    }
  }
  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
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
    press(code) {
      if (capturesKey(code)) handlePress(code);
    },
    release: handleRelease,
    pause,
    resume,
    setSkin(skin) {
      palette = ASTEROIDS_PALETTES[skin];
      draw();
    },
    end() {
      setStatus("over");
    },
    restart() {
      clearInput();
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
