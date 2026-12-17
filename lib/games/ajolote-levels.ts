// SPEC 13: niveles de AJOLOTE. Posiciones y anchos en celdas, velocidades en celdas/segundo.
export const COLS = 16;
export const ROWS = 12;
export const REFUGE_ROW = 0;
export const MEDIAN_ROW = 5;
export const START_ROW = 11;
// Columna izquierda de cada refugio (ocupa 2 columnas).
export const REFUGES = [1, 5, 9, 13] as const;
// Cada carril se repite cada LOOP celdas; MAX_WIDTH queda fuera del tablero para entrar sin saltos.
export const LOOP = 20;
export const MAX_WIDTH = LOOP - COLS;
export type LaneKind = "trajinera" | "lirio" | "triciclo" | "combi" | "camion";
export type LaneItem = {
  x: number; // posición inicial en [0, LOOP)
  width: number;
};
export type Lane = {
  row: number;
  kind: LaneKind;
  dir: 1 | -1;
  speed: number;
  items: readonly LaneItem[];
};
export type Level = readonly Lane[];
const WIDTHS = { triciclo: 1, combi: 2, camion: 3 } as const;
// Vehículos: ancho fijo por tipo.
function road(
  row: number,
  kind: keyof typeof WIDTHS,
  dir: 1 | -1,
  speed: number,
  xs: number[],
): Lane {
  const items = xs.map((x) => ({ x, width: WIDTHS[kind] }));
  return { row, kind, dir, speed, items };
}
// Canal: pares [posición, ancho].
function canal(
  row: number,
  kind: "trajinera" | "lirio",
  dir: 1 | -1,
  speed: number,
  pairs: [number, number][],
): Lane {
  const items = pairs.map(([x, width]) => ({ x, width }));
  return { row, kind, dir, speed, items };
}
export const LEVELS: readonly Level[] = [
  // 1 · Amanecer tranquilo: plataformas anchas, poco tráfico.
  [
    canal(1, "trajinera", 1, 1.4, [
      [0, 4],
      [7, 3],
      [13, 4],
    ]),
    canal(2, "lirio", -1, 1.1, [
      [1, 3],
      [6, 3],
      [11, 3],
      [16, 2],
    ]),
    canal(3, "trajinera", 1, 2, [
      [2, 4],
      [9, 4],
      [15, 3],
    ]),
    canal(4, "lirio", -1, 1.3, [
      [0, 3],
      [5, 3],
      [10, 3],
      [15, 3],
    ]),
    road(6, "camion", -1, 1.2, [0, 10]),
    road(7, "combi", 1, 1.6, [3, 13]),
    road(8, "triciclo", -1, 1.4, [1, 8, 15]),
    road(9, "combi", 1, 1.3, [0, 9]),
    road(10, "triciclo", -1, 1.1, [4, 11, 17]),
  ],
  // 2 · Mercado: más vehículos y lirios cortos.
  [
    canal(1, "lirio", -1, 1.5, [
      [0, 3],
      [5, 2],
      [10, 3],
      [15, 2],
    ]),
    canal(2, "trajinera", 1, 2.2, [
      [1, 3],
      [8, 4],
      [15, 3],
    ]),
    canal(3, "trajinera", -1, 1.6, [
      [0, 2],
      [5, 3],
      [11, 2],
      [15, 3],
    ]),
    canal(4, "lirio", 1, 1.4, [
      [2, 3],
      [7, 3],
      [12, 2],
      [17, 2],
    ]),
    road(6, "combi", 1, 2, [0, 7, 14]),
    road(7, "camion", -1, 1.5, [2, 12]),
    road(8, "triciclo", 1, 2.6, [0, 6, 13]),
    road(9, "camion", -1, 1.3, [5, 15]),
    road(10, "combi", 1, 1.5, [1, 8, 15]),
  ],
  // 3 · Hora punta: carriles rápidos alternos.
  [
    canal(1, "trajinera", 1, 2.6, [
      [0, 3],
      [7, 2],
      [13, 3],
    ]),
    canal(2, "lirio", -1, 1.8, [
      [2, 2],
      [7, 3],
      [13, 2],
      [17, 2],
    ]),
    canal(3, "trajinera", 1, 1.2, [
      [1, 2],
      [6, 2],
      [11, 3],
      [17, 2],
    ]),
    canal(4, "trajinera", -1, 2.4, [
      [0, 3],
      [6, 3],
      [14, 3],
    ]),
    road(6, "triciclo", -1, 3.2, [0, 9]),
    road(7, "camion", 1, 1.8, [0, 7, 14]),
    road(8, "combi", -1, 2.4, [3, 9, 16]),
    road(9, "triciclo", 1, 1.6, [1, 5, 11, 15]),
    road(10, "camion", -1, 1.6, [6, 16]),
  ],
  // 4 · Noche de fiesta: huecos estrechos y muchos lirios.
  [
    canal(1, "lirio", 1, 2, [
      [0, 2],
      [5, 2],
      [10, 2],
      [15, 2],
    ]),
    canal(2, "trajinera", -1, 2.8, [
      [3, 3],
      [10, 2],
      [16, 2],
    ]),
    canal(3, "lirio", 1, 1.7, [
      [1, 3],
      [7, 2],
      [12, 2],
      [17, 2],
    ]),
    canal(4, "trajinera", -1, 2, [
      [0, 2],
      [5, 2],
      [10, 3],
      [16, 2],
    ]),
    road(6, "camion", 1, 2.4, [0, 7, 14]),
    road(7, "triciclo", -1, 3.5, [2, 8, 15]),
    road(8, "camion", 1, 1.9, [3, 10, 16]),
    road(9, "combi", -1, 2.8, [0, 7, 13]),
    road(10, "triciclo", 1, 2.2, [0, 5, 10, 15]),
  ],
];
