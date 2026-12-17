// SPEC 14: IA pura de los centinelas de LABERINTO NEÓN (sin estado ni DOM).
// Distancias por pasillos (BFS) y elección de dirección en cada centro de celda.
import { COLS, ROWS } from "./laberinto-puntos-mazes";
export type Dir = 0 | 1 | 2 | 3; // arriba, derecha, abajo, izquierda (orden de empate)
export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;
export const opposite = (dir: Dir) => ((dir + 2) % 4) as Dir;
export const cellIndex = (col: number, row: number) => row * COLS + col;
const FAR = 9999;
export const isWall = (rows: readonly string[], col: number, row: number) =>
  row < 0 || row >= ROWS || rows[row][col] === "#";
export const isTerminal = (rows: readonly string[], col: number, row: number) =>
  rows[row]?.[col] === "T";
// Una fila con portal tiene `=` en la columna 0 (y en la 31 por simetría).
export const hasPortal = (rows: readonly string[], row: number) =>
  rows[row]?.[0] === "=";
/** Celda vecina en `dir`, cruzando portales; `null` si es muro o borde. */
export function step(
  rows: readonly string[],
  col: number,
  row: number,
  dir: Dir,
): [number, number] | null {
  let c = col + DX[dir];
  const r = row + DY[dir];
  if (c < 0 || c >= COLS) {
    if (!hasPortal(rows, r)) return null;
    c = (c + COLS) % COLS;
  }
  return isWall(rows, c, r) ? null : [c, r];
}
/** Distancia por pasillos desde `from` a cada celda (FAR si inalcanzable). */
export function distanceMap(
  rows: readonly string[],
  from: readonly [number, number],
): Int16Array {
  const dist = new Int16Array(COLS * ROWS).fill(FAR);
  const queue = new Int16Array(COLS * ROWS);
  let head = 0;
  let tail = 0;
  dist[cellIndex(from[0], from[1])] = 0;
  queue[tail++] = cellIndex(from[0], from[1]);
  while (head < tail) {
    const index = queue[head++];
    const col = index % COLS;
    const row = (index - col) / COLS;
    for (let d = 0; d < 4; d++) {
      const next = step(rows, col, row, d as Dir);
      if (!next) continue;
      const n = cellIndex(next[0], next[1]);
      if (dist[n] !== FAR) continue;
      dist[n] = dist[index] + 1;
      queue[tail++] = n;
    }
  }
  return dist;
}
/** Salidas posibles de una celda para un centinela (nunca vuelve a terminales). */
export function exits(
  rows: readonly string[],
  col: number,
  row: number,
): Dir[] {
  const out: Dir[] = [];
  for (let d = 0; d < 4; d++) {
    const next = step(rows, col, row, d as Dir);
    if (next && !isTerminal(rows, next[0], next[1])) out.push(d as Dir);
  }
  return out;
}
/**
 * Dirección hacia el objetivo según `dist` (mapa desde el objetivo), sin marcha
 * atrás salvo que no haya otra salida. Empates: arriba, derecha, abajo, izquierda.
 */
export function chooseDirection(
  rows: readonly string[],
  col: number,
  row: number,
  current: Dir,
  dist: Int16Array,
): Dir {
  const options = exits(rows, col, row).filter((d) => d !== opposite(current));
  if (options.length === 0) return opposite(current);
  let best = options[0];
  let bestDist = FAR + 1;
  for (const dir of options) {
    const next = step(rows, col, row, dir);
    if (!next) continue;
    const d = dist[cellIndex(next[0], next[1])];
    if (d < bestDist) {
      bestDist = d;
      best = dir;
    }
  }
  return best;
}
/** Dirección aleatoria sin marcha atrás (centinela aturdido). */
export function randomDirection(
  rows: readonly string[],
  col: number,
  row: number,
  current: Dir,
  random: () => number,
): Dir {
  const options = exits(rows, col, row).filter((d) => d !== opposite(current));
  if (options.length === 0) return opposite(current);
  return options[Math.floor(random() * options.length)];
}
/** Cruce = celda con 3 o más salidas transitables (contando portales). */
export function isCrossing(rows: readonly string[], col: number, row: number) {
  return exits(rows, col, row).length >= 3;
}
/**
 * Objetivo del INTERCEPTOR: el siguiente cruce en la dirección de VOLTA, hasta
 * `reach` celdas; si no hay, la propia celda de VOLTA.
 */
export function crossingAhead(
  rows: readonly string[],
  col: number,
  row: number,
  dir: Dir,
  reach: number,
): [number, number] {
  let c = col;
  let r = row;
  for (let i = 0; i < reach; i++) {
    const next = step(rows, c, r, dir);
    if (!next || isTerminal(rows, next[0], next[1])) break;
    [c, r] = next;
    if (isCrossing(rows, c, r)) return [c, r];
  }
  return [col, row];
}
