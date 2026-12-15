# SPEC 09 — Juego Snake

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 08
> **Date:** 2026-12-15
> **Objective:** Añadir al catálogo el juego SNAKE (id `snake`), jugable en `/juegos/snake/jugar`, creado desde cero con las frutas de `references/source-assets/snake-assets/`, con HUD, modal y leaderboard real en el Salón.

## Por qué existe este spec

SPEC 07 generalizó el flujo (`games.playable`, `GAME_REGISTRY`, `score-board`, Salón con `realBoards`) y SPEC 08 lo confirmó con Arkanoid. Snake es el cuarto juego con motor real y solo hay que **añadir**: fila en `games`, motor, componente y entrada de registro. No hay código de referencia: solo un spritesheet de frutas (`fruits.png`, 3790×442) y un atlas (`sprites.js`) tomados de Google Snake. Convive con SERPENTINA (`serpentina`, arena simulada, `cover-snake`), que no cambia.

Modo: **solo añadir** (los hardcodes de `asteroides` solo quedan en migraciones históricas ya aplicadas; `lib/games/registry.ts` existe).

## Scope

**In:**

- Fila nueva `snake` en `games` por migración (`position = 11`, `playable = true`), portada `cover-snake-arcade` en `app/globals.css` (**no** `cover-snake`: ya lo usa SERPENTINA).
- Motor `lib/games/snake.ts` sin React: canvas, bucle de paso fijo, teclado, callbacks.
- Gameplay clásico en rejilla con muros letales:
  - Rejilla 20×15 celdas de 32 px (canvas lógico 640×480, 4:3).
  - Serpiente inicial de 3 celdas en (3,7),(4,7),(5,7) con la cabeza en (5,7), avanzando a la derecha.
  - Una fruta a la vez en una celda libre aleatoria; sprite aleatorio de las 22 frutas (distinto del anterior); siempre +10 puntos y crece 1 celda.
  - Game over al chocar con un muro o con el propio cuerpo (la cola que se retira en ese mismo paso no cuenta como choque).
  - Llenar las 300 celdas → `over` (victoria; el modal muestra el score).
  - Sin vidas.
  - Velocidad: `level = min(8, 1 + floor(frutas / 5))`; intervalo de paso `max(70, 140 − 10·(level − 1))` ms (140 ms en nivel 1, 70 ms desde nivel 8).
  - Cola de entrada de máximo 2 giros pendientes; se ignora la dirección contraria a la última aplicada y la repetida.
- Sprites: `public/games/snake/fruits.png` (copia de `references/source-assets/snake-assets/fruits.png`) y `lib/games/snake-sprites.ts` con `FRUITS` tipado (22 recortes de la fila pixel-art `y = 136`, `h = 160`). Los nombres de `sprites.js` están desajustados respecto a la hoja: se renombran tras verificar visualmente cada recorte.
- Serpiente dibujada por el canvas (cabeza y cuerpo en verde neón, ojos en la cabeza, tablero oscuro con damero sutil); frutas con el sprite escalado a alto 28 px conservando proporción, centrado en la celda.
- Componente cliente `components/games/snake-canvas.tsx`.
- Entrada `snake` en `GAME_REGISTRY` (`hud: { lives: false, lines: false, length: true }`, `initial: { score: 0, level: 1, length: 3 }`); `GameStats` gana `length?: number` y `hud` gana `length?: boolean` (opcional: los demás juegos no cambian). El HUD muestra PUNTOS, NIVEL y LONGITUD.
- HUD React, modal "FIN DEL JUEGO", "JUGAR DE NUEVO".
- Pantalla inicial "PULSA ESPACIO" con controles; pausa con botón, `P`/`Esc` y automática.
- Controles: `←↑→↓` y `W A S D`.
- Canvas 640×480 escalado al CRT con `devicePixelRatio`; aviso "REQUIERE TECLADO" en táctil.
- Guardado real con `submitScore` y top 10 en la pestaña SNAKE del Salón.

**Out of scope:**

- Auth, `user_id`, anti-trampas, rate limit, moderación de nombres.
- Sonido.
- Controles táctiles (swipe) y gamepad.
- Frutas con valores distintos, vidas, niveles con obstáculos, modo wrap, power-ups, 2 jugadores.
- Rejilla 17×15 de Google Snake (no cabe en 4:3 del CRT).
- Recolorear los sprites con tokens neón.
- `best`/`plays` calculados; leaderboard en detalle y home.
- SERPENTINA y los demás juegos con arena simulada.
- Tests automatizados.

## Data model

Migración `supabase/migrations/<timestamp>_snake_game.sql`:

```sql
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('snake', 'SNAKE', 'Come frutas, crece y no te choques.',
   'Guía a la serpiente con las flechas o WASD para comer frutas y crecer. Cada fruta suma 10 puntos y la serpiente acelera. Si chocas con un muro o con tu propio cuerpo, se acabó.',
   'ARCADE', 'cover-snake-arcade', 'cyan', 0, '0', 11, true);
```

```ts
// lib/games/snake.ts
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

export type SnakeGame = {
  pause(): void;
  resume(): void;
  end(): void; // botón FIN: fuerza "over"
  restart(): void; // partida nueva, directa a "playing"
  destroy(): void; // cancela rAF y quita listeners
};

export function createSnake(
  canvas: HTMLCanvasElement,
  callbacks: SnakeCallbacks,
): SnakeGame;
```

```ts
// lib/games/snake-sprites.ts
export type FruitSprite = {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
};
export const FRUITS: readonly FruitSprite[]; // 22 entradas, y = 136, h = 160
```

Convenciones:

- Todo el estado (serpiente, dirección, cola de giros, fruta, acumulador de tiempo, teclas, `lastTime`) vive dentro de la instancia; sin globals de módulo mutables. El spritesheet se carga por instancia con `Image`; el motor dibuja frutas solo cuando está cargado (si falla la carga, dibuja la fruta como círculo de color: el juego sigue siendo jugable).
- Bucle `requestAnimationFrame` con acumulador; `dt` limitado para evitar saltos tras pausa; se reinicia `lastTime` al reanudar.
- El canvas no dibuja puntuación, nivel, longitud, GAME OVER ni victoria; sí dibuja tablero, serpiente, fruta y "PULSA ESPACIO".
- Victoria y game over pasan a `over`; el estado "win" no sale al exterior.
- Score máximo = 297 frutas × 10 = 2970, dentro del CHECK 0–999999 de `scores`.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams`. La UI nueva (portada, aviso táctil, estilos del canvas, stat LONGITUD del HUD) usa el skill `frontend-design`.

1. **Migración.** Fila `snake` (`playable = true`, `position = 11`). `npm run db:push`, `npm run db:types`. Verificar: `select count(*) from games` = 12 y `select id from games where playable` = `asteroides`, `tetris`, `arkanoid`, `snake`.
2. **Catálogo y portada.** Estilo `cover-snake-arcade` en `app/globals.css`. Verificar: aparece en la biblioteca, `cover-snake` de SERPENTINA intacto y `/juegos/snake` carga (arena simulada mientras no esté en el registro).
3. **Assets y sprites.** Copiar `fruits.png` a `public/games/snake/`; `lib/games/snake-sprites.ts` con `FRUITS` (x de `sprites.js` en orden de hoja, nombres corregidos tras comprobar cada recorte contra la imagen). Verificar: cada recorte contiene una sola fruta completa y `npm run build`.
4. **Motor.** Crear `lib/games/snake.ts` con `createSnake` y el contrato; estado `ready` inicial. Verificar: `npm run build`.
5. **Componente.** `components/games/snake-canvas.tsx` (client), patrón de `arkanoid-canvas.tsx`: motor en `useEffect`, `useEffectEvent` para callbacks, `destroy()` al desmontar, `gameRef`, aviso "REQUIERE TECLADO".
6. **Registro y HUD.** Entrada `snake` en `lib/games/registry.ts`; `GameStats.length?` y `hud.length?`; `components/game-player.tsx` muestra LONGITUD cuando `hud.length`. Verificar: partida completa jugable; Asteroides, Tetris, Arkanoid y los simulados iguales.
7. **Teclado y pausa.** `P`/`Esc` alternan pausa; `preventDefault` en flechas, WASD no hace falta, y Espacio solo en `ready`/`playing`; pausa en `visibilitychange` y `blur`; limpiar teclas y cola de giros al pausar; reiniciar `lastTime` al reanudar.
8. **Escalado y táctil.** Reutilizar la clase 4:3 del canvas con `devicePixelRatio` y redimensionado; aviso `@media (hover: none) and (pointer: coarse)`. Estilos en `app/globals.css`.
9. **Leaderboard.** Verificar que `submitScore` acepta `snake` (vía `playable`) y que el Salón muestra su pestaña con `getTopScores("snake", 10)` en `<Suspense>`.
10. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `games` tiene 12 filas; `playable = true` solo en `asteroides`, `tetris`, `arkanoid` y `snake`.
- [ ] `/juegos/snake/jugar` muestra "PULSA ESPACIO" con los controles; nada se mueve hasta pulsarlo.
- [ ] `←↑→↓` y `W A S D` giran la serpiente; la página no hace scroll con flechas ni Espacio durante la partida.
- [ ] El tablero es 20×15 celdas; la serpiente empieza con 3 celdas en la fila 7 yendo a la derecha; hay exactamente una fruta en una celda libre.
- [ ] Comer una fruta suma 10 puntos, crece 1 celda, el HUD sube PUNTOS y LONGITUD y aparece otra fruta con sprite distinto, nunca sobre la serpiente.
- [ ] Las 22 frutas se ven completas (sin recortes cortados) y mantienen proporción.
- [ ] Pulsar la dirección contraria no mata a la serpiente; dos giros rápidos seguidos en un mismo intervalo se aplican en pasos consecutivos.
- [ ] Chocar con un muro o con el cuerpo abre el modal; moverse a la celda que deja libre la cola no cuenta como choque.
- [ ] El nivel sube cada 5 frutas (máx. 8) y el intervalo pasa de 140 ms a 70 ms en pasos de 10 ms.
- [ ] Al chocar, al llenar el tablero o al pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios); con `ANA`, "GUARDAR PUNTUACIÓN" muestra `PUNTUACIÓN GUARDADA_` y existe una fila `player_name='ANA'`, `game_id='snake'` con el score del HUD.
- [ ] Esa puntuación aparece en la pestaña SNAKE de `/salon` sin vaciar caché a mano; orden `score desc`, máximo 10, empate: la más antigua primero.
- [ ] Con `scores` vacía para Snake: "SIN PUNTUACIONES AÚN".
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica; con la BD inaccesible el modal muestra un error y permite reintentar.
- [ ] Un `insert` directo con la publishable key de score negativo, >999999 o `game_id` de juego no `playable` (p. ej. `serpentina`) es rechazado; `update`/`delete` rechazados.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, nivel 1 y longitud 3, directo a `playing`.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan el juego ("EN PAUSA"); al reanudar la serpiente no salta ni avanza varias celdas.
- [ ] Tras PAUSA/REANUDAR con el ratón, Espacio no vuelve a pausar.
- [ ] El canvas mantiene 4:3 sin desbordar el CRT a 1440 px y 375 px; en emulación táctil aparece "REQUIERE TECLADO".
- [ ] Salir y volver no duplica bucle ni listeners (la velocidad de la serpiente no cambia).
- [ ] El canvas no dibuja puntuación, nivel, longitud, GAME OVER ni victoria.
- [ ] No se reproduce ningún sonido.
- [ ] Asteroides, Tetris, Arkanoid, SERPENTINA y los demás juegos con arena simulada se comportan igual que antes (el HUD de los demás no muestra LONGITUD); el "GUARDAR PUNTUACIÓN" de los simulados sigue siendo mock.
- [ ] La biblioteca muestra 12 tarjetas, el chip `ARCADE` pasa de 5 a 6 y el Salón tiene 12 pestañas (sustituye las cifras 11 y 5 de SPEC 08).
- [ ] `/juegos/snake` muestra título, descripción y leaderboard mock; la tarjeta usa `cover-snake-arcade`.
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes:** juego nuevo con id `snake`, `ARCADE` y `cyan`. **No:** sustituir ni convertir SERPENTINA (mismo criterio que BLOQUE BUSTER/ARKANOID).
- **Yes:** portada `cover-snake-arcade`. **No:** reutilizar `cover-snake` (colisión con SERPENTINA).
- **Yes:** reglas clásicas con muros letales y sin vidas. **No:** wrap, vidas, niveles con obstáculos.
- **Yes:** rejilla 20×15 y canvas 640×480 (4:3, encaja en el CRT). **No:** 17×15 de Google Snake ni 600×540.
- **Yes:** fruta aleatoria de las 22, siempre +10. **No:** valores distintos por fruta.
- **Yes:** serpiente dibujada por canvas, frutas con el spritesheet original. **No:** sprites de serpiente ni recoloreado neón.
- **Yes:** stats `{score, level, length}` y HUD con LONGITUD vía campos opcionales en el registro. **No:** reutilizar el slot `lines` con otra etiqueta ni tocar el HUD de otros juegos.
- **Yes:** flechas + WASD. **No:** controles táctiles.
- **Yes:** sonido fuera de alcance; pantalla "PULSA ESPACIO" inicial; "JUGAR DE NUEVO" directo.
- **Yes:** `best` y `plays` estáticos (`0` y `'0'`).

## Risks

| Riesgo                                                         | Mitigación                                                                    |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Strict Mode monta dos veces y deja dos bucles/listeners        | `destroy()` completo; criterio de salir y volver                             |
| Re-render de React en cada frame                               | `onStats` solo cuando cambia un valor                                        |
| Espacio activa el botón con foco                              | `preventDefault` y quitar foco; criterio específico                         |
| Nombres de `sprites.js` desajustados respecto a la hoja      | Reasignar nombres tras verificar cada recorte; criterio de 22 frutas completas |
| Recortes de ancho variable (110–170 px) deformados al escalar | Escalar por alto (28 px) conservando proporción y centrar                     |
| Spritesheet sin cargar o con error                             | Dibujar fruta de respaldo (círculo); el juego no depende de la imagen         |
| Giro doble rápido provoca marcha atrás y muerte instantánea | Cola de 2 giros validada contra la última dirección aplicada                 |
| Colocar fruta en rejilla casi llena es costoso o no termina    | Elegir entre celdas libres calculadas; si no hay, victoria                     |
| Estado de React sobrevive al volver (`cacheComponents`)      | `ready` resetea `saved` y `saveError`, como en SPEC 06                   |
| Puntuaciones falsas (sin anti-trampas)                         | CHECKs de rango/formato; asumido, spec futura                                  |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Anti-trampas, rate limit, moderación de nombres.
- Sonido y efectos.
- Controles táctiles (swipe), gamepad, 2 jugadores.
- Frutas con valor distinto, vidas, obstáculos, wrap, power-ups.
- `best` y `plays` calculados; leaderboard en detalle y home.
- Sustituir o tocar SERPENTINA y otros juegos simulados.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
