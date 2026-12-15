# SPEC 07 — Juego Tetris

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 02, SPEC 05, SPEC 06
> **Date:** 2026-12-15
> **Objective:** Añadir al catálogo el juego nuevo TETRIS (id `tetris`), jugable en `/juegos/tetris/jugar`, portando `references/started-games/03-tetris/` a un módulo TypeScript con HUD, modal y leaderboard real en el Salón, y generalizar los hardcodes de `asteroides` para que cualquier juego con motor real reutilice el mismo flujo.

## Por qué existe este spec

SPEC 05 y SPEC 06 integraron ASTEROIDES con valores fijos (`isAsteroids`, `REAL_GAME_ID`, `gameId !== "asteroides"`, política RLS `scores_insert_asteroides`). Tetris es el segundo juego con motor real: antes de duplicar esas ramas, este spec las convierte en un registro y una columna `games.playable`, y después añade Tetris sobre esa base. El Tetris de referencia es JavaScript con globals y DOM propio (canvas de tablero, canvas NEXT, panel lateral, overlay y tema claro/oscuro).

## Scope

**In:**

- **Generalización (primero):** columna `games.playable`, política RLS de insert por esa columna, `submitScore` validando contra `games`, registro de motores `lib/games/registry.ts`, `GamePlayer` y Salón sin ramas por id. Asteroides sigue igual.
- Fila nueva `tetris` en `games` por migración (`position = 9`, `playable = true`), independiente de CAÍDA. Portada `cover-tetris` en `app/globals.css`.
- Motor `lib/games/tetris.ts` sin React: canvas, bucle, teclado, callbacks.
- Gameplay idéntico al original:
  - Tablero 10×20, bloques de 30 px, 8 piezas (I, O, T, S, Z, J, L y N "tuerca" 3×3 hueca) con los colores originales.
  - Rotación horaria con wall kicks `[0, -1, 1, -2, 2]`.
  - Pieza fantasma (`globalAlpha` 0.2) y pieza siguiente (NEXT).
  - Soft drop +1 punto por fila; hard drop +2 puntos por celda.
  - Líneas: `[0, 100, 300, 500, 800] × nivel`; nivel = `floor(líneas / 10) + 1`; intervalo de caída `max(100, 1000 − (nivel − 1) × 90)` ms.
  - Game over cuando la pieza recién generada colisiona.
- Componente cliente `components/games/tetris-canvas.tsx`.
- HUD React con puntuación, líneas y nivel reales. **Sin vidas** (el HUD las oculta para este juego).
- Game over abre el modal "FIN DEL JUEGO" existente; "JUGAR DE NUEVO" reinicia el motor directo a `playing`.
- Pantalla inicial "PULSA ESPACIO" con los controles.
- Pausa: botón PAUSA/REANUDAR, teclas `P` / `Esc`, y automática al ocultar la pestaña o perder el foco.
- Canvas lógico 800×600 (4:3) con el tablero 300×600 y el NEXT dibujados dentro, escalado al CRT con `devicePixelRatio`.
- Aspecto original (colores de piezas y fantasma) sobre fondo oscuro; sin tema claro/oscuro.
- Aviso "REQUIERE TECLADO" en dispositivos táctiles.
- Guardado real de puntuaciones con `submitScore` y top 10 en la pestaña TETRIS del Salón ("SIN PUNTUACIONES AÚN" si está vacío).

**Out of scope (para specs futuros):**

- Autenticación, `profiles`, ligar scores a `user_id`.
- Anti-trampas, rate limit, moderación de nombres.
- `best` y `plays` calculados desde `scores`; leaderboard real en el detalle `/juegos/[id]` y en la home.
- Controles táctiles y gamepad.
- Sonido.
- Toggle claro/oscuro y `localStorage` del original.
- Hold piece, bolsa 7-bag, rotación SRS, T-spins u otras mecánicas nuevas.
- Recolorear el juego con los tokens neón.
- CAÍDA y los demás juegos con arena simulada: no cambian.
- Tests automatizados.

## Data model

Migración `supabase/migrations/<timestamp>_playable_games_and_tetris.sql`:

```sql
-- 1) Generalización
alter table public.games add column playable boolean not null default false;
update public.games set playable = true where id = 'asteroides';

drop policy "scores_insert_asteroides" on public.scores;
create policy "scores_insert_playable"
  on public.scores for insert
  to anon, authenticated
  with check (game_id in (select id from public.games where playable));

-- 2) Juego nuevo
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('tetris', 'TETRIS', 'Encaja las piezas y limpia líneas.',
   'Rota, mueve y deja caer piezas sobre un tablero de 10×20. Completa líneas para subir de nivel y acelerar la caída. Cuidado con la pieza tuerca: tiene un hueco.',
   'PUZZLE', 'cover-tetris', 'yellow', 0, '0', 9, true);
```

```ts
// lib/games/tetris.ts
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

export type TetrisGame = {
  pause(): void;
  resume(): void;
  end(): void; // botón FIN: fuerza "over"
  restart(): void; // partida nueva, directa a "playing"
  destroy(): void; // cancela rAF y quita listeners y observers
};

export function createTetris(
  canvas: HTMLCanvasElement,
  callbacks: TetrisCallbacks,
): TetrisGame;
```

```ts
// lib/games/registry.ts — contrato común mínimo (generalización)
export type GameStats = {
  score: number;
  level: number;
  lives?: number;
  lines?: number;
};
export type GameStatus = "ready" | "playing" | "paused" | "over";
export type GameHandle = {
  pause(): void;
  resume(): void;
  end(): void;
  restart(): void;
  destroy(): void;
};
export type GameCanvasProps = {
  gameRef: RefObject<GameHandle | null>;
  onStats: (stats: GameStats) => void;
  onStatus: (status: GameStatus) => void;
};
export type GameEntry = {
  Canvas: ComponentType<GameCanvasProps>;
  hud: { lives: boolean; lines: boolean }; // qué contadores muestra el HUD
  initial: GameStats;
};
export const GAME_REGISTRY: Record<string, GameEntry>;
```

Convenciones:

- Todo el estado vive dentro de la instancia; ningún global de módulo mutable.
- El motor no dibuja puntuación, líneas, nivel ni GAME OVER. Sí dibuja tablero, fantasma, NEXT y la pantalla "PULSA ESPACIO".
- El score se satura en 999999 para respetar el CHECK de `scores`.
- `playable` es la única fuente de verdad de qué juegos aceptan scores; el registro cliente decide qué juegos tienen motor.
- Los tipos de motor de Asteroides y Tetris deben ser asignables a `GameHandle`/`GameStats` sin cambiar el motor de Asteroides.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams`. La UI nueva (portada, aviso táctil, HUD sin vidas, estilos del canvas) usa el skill `frontend-design`.

**Generalización (pasos G1–G5; tras cada uno Asteroides debe seguir igual)**

1. **G1. Migración de `playable`.** Parte 1 de la migración (columna, `update` de asteroides, política nueva). `npm run db:push`, `npm run db:types`. Verificar: `select id from games where playable` = `asteroides` y el insert de un score de asteroides sigue funcionando.
2. **G2. Server Action.** `app/juegos/[id]/jugar/actions.ts`: sustituir `gameId !== "asteroides"` por una comprobación de que el juego existe y `playable` (lectura con `createPublicClient()`), manteniendo `invalid`/`failed` sin lanzar y `revalidateTag(\`scores:${gameId}\`, { expire: 0 })`. Verificar: guardar un score de Asteroides funciona; un `gameId`no jugable devuelve`invalid`.
3. **G3. Registro.** Crear `lib/games/registry.ts` con `GAME_REGISTRY` y la entrada `asteroides` (usa `AsteroidsCanvas`, `hud: { lives: true, lines: false }`).
4. **G4. Reproductor.** `components/game-player.tsx`: sustituir `isAsteroids` y los imports directos del motor por `GAME_REGISTRY[id]`; HUD según `entry.hud`; la arena simulada queda para ids sin entrada. Verificar: partida completa de Asteroides igual que antes; CAÍDA y los demás, igual.
5. **G5. Salón.** `components/asteroids-board.tsx` → `components/score-board.tsx` (prop `gameId`); `app/salon/page.tsx` construye `realBoards: Record<string, ReactNode>` para los juegos `playable`; `components/hall-of-fame.tsx` recibe `realBoards` y pierde `REAL_GAME_ID`/`realBoard`. Verificar: la pestaña ASTEROIDES muestra el mismo top real.

**Juego nuevo**

6. **Catálogo.** Parte 2 de la migración (fila `tetris`) y estilo `cover-tetris` en `app/globals.css`. `npm run db:push`, `npm run db:types`. Verificar: aparece en la biblioteca y `/juegos/tetris` carga (arena aún simulada al no estar en el registro).
7. **Motor.** Portar `references/started-games/03-tetris/game.js` a `lib/games/tetris.ts` con `createTetris` y el contrato. Sin DOM propio: sin `getElementById`, overlay, panel lateral ni tema. Dibujar tablero, rejilla, fantasma y NEXT en el canvas 800×600; quitar el reinicio del botón del HTML. Verificar: `npm run build`.
8. **Componente.** `components/games/tetris-canvas.tsx` (client), patrón de `asteroids-canvas.tsx`: crea el motor en `useEffect`, `useEffectEvent` para callbacks, `destroy()` al desmontar, expone la instancia por `gameRef`, aviso "REQUIERE TECLADO".
9. **Registro.** Añadir la entrada `tetris` (`hud: { lives: false, lines: true }`, `initial: { score: 0, lines: 0, level: 1 }`). Verificar: partida completa jugable; los demás juegos igual.
10. **Teclado y pausa.** `P` / `Esc` alternan pausa; `preventDefault` en flechas, Espacio y `X` solo en `ready` y `playing`; Espacio no activa un botón con foco; limpiar entradas al pausar o perder foco; pausa en `visibilitychange` (oculta) y `blur`; al reanudar se reinicia `lastTime` y el acumulador de caída.
11. **Escalado y táctil.** Reutilizar la clase 4:3 del canvas con `devicePixelRatio` y redimensionado; aviso `@media (hover: none) and (pointer: coarse)`. Estilos en `app/globals.css`.
12. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] Existe `games.playable`; solo `asteroides` y `tetris` son `true`; la política `scores_insert_playable` sustituye a `scores_insert_asteroides`.
- [ ] `get_advisors` (security) no reporta tablas sin RLS.
- [ ] Un `insert` directo con la publishable key de un score negativo, mayor que 999999 o con `game_id` de un juego no `playable` (por ejemplo `caida`) es rechazado; `update` y `delete` sobre `scores` también.
- [ ] Asteroides se comporta igual que antes de la generalización (HUD con vidas, guardado y pestaña del Salón).
- [ ] `/juegos/tetris/jugar` muestra "PULSA ESPACIO" con los controles; nada se mueve hasta pulsarlo.
- [ ] `←` `→` mueven, `↑` y `X` rotan, `↓` baja una fila (+1 punto), Espacio hace hard drop (+2 por celda); la página no hace scroll con esas teclas durante la partida.
- [ ] Una rotación junto a la pared aplica wall kick en lugar de descartarse.
- [ ] Limpiar 1, 2, 3 y 4 líneas suma 100, 300, 500 y 800 multiplicado por el nivel previo, y el HUD lo refleja.
- [ ] El nivel sube cada 10 líneas y la caída se acelera (`max(100, 1000 − (nivel − 1) × 90)` ms).
- [ ] Se ven la pieza fantasma, la siguiente pieza (NEXT) y la pieza N hueca aparece en la rotación aleatoria.
- [ ] El HUD muestra puntuación, líneas y nivel, y no muestra vidas.
- [ ] Al no caber la pieza nueva, o al pulsar FIN, se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios); con `ANA`, "GUARDAR PUNTUACIÓN" muestra `PUNTUACIÓN GUARDADA_` y existe una fila `player_name='ANA'` en `scores` con `game_id='tetris'` y el score del HUD.
- [ ] Esa puntuación aparece en la pestaña TETRIS de `/salon` sin vaciar caché a mano; el top se ordena por puntuación descendente, máximo 10, y en empate va primero la más antigua.
- [ ] Con `scores` vacía para Tetris, su pestaña muestra "SIN PUNTUACIONES AÚN".
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica; con la BD inaccesible el modal muestra un error y permite reintentar.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, 0 líneas y nivel 1, directo a `playing`.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan el juego y muestran "EN PAUSA"; al reanudar la pieza no salta ni cae de golpe.
- [ ] Tras pulsar PAUSA y REANUDAR con el ratón, Espacio hace hard drop y no vuelve a pausar.
- [ ] El canvas mantiene 4:3 sin desbordar el CRT en anchos de 1440 px y 375 px; en emulación táctil aparece "REQUIERE TECLADO".
- [ ] Salir de la página y volver no duplica el bucle ni los listeners (la velocidad de caída no cambia).
- [ ] El canvas no dibuja puntuación, líneas, nivel ni GAME OVER.
- [ ] La puntuación no supera 999999 aunque la partida lo haría.
- [ ] CAÍDA y los demás juegos con arena simulada se comportan igual que antes; "GUARDAR PUNTUACIÓN" de esos juegos sigue siendo mock.
- [ ] La biblioteca muestra 10 tarjetas, el chip `PUZZLE` deja 2 (CAÍDA y TETRIS) y el Salón tiene 10 pestañas (sustituye las cifras 9 y 1 de SPEC 06).
- [ ] `/juegos/tetris` muestra título, descripción y leaderboard mock; la tarjeta usa `cover-tetris`.

## Decisions

- **Yes:** juego nuevo con id `tetris`, aunque CAÍDA sea parecido. **No:** sustituir la arena de CAÍDA (mismo criterio que ASTEROIDES/ROCAS).
- **Yes:** generalizar en este mismo spec con `games.playable` y registro cliente, antes del segundo motor. **No:** copiar otra rama `id === "tetris"` ni ampliar la política RLS con un segundo id.
- **Yes:** `playable` en BD valida el guardado en servidor; el registro cliente decide qué juegos tienen motor. **No:** una abstracción común de motor más allá de `GameHandle`/`GameStats`.
- **Yes:** mantener las 8 piezas, incluida la tuerca N, como en el código original. **No:** reducir a las 7 clásicas.
- **Yes:** stats `{score, lines, level}` y HUD sin vidas. **No:** fingir `lives = 1`.
- **Yes:** NEXT y pieza fantasma dentro del canvas (son parte del juego); score, líneas y nivel en React. **No:** panel lateral HTML ni overlay propios del original.
- **Yes:** canvas lógico 800×600 con el tablero 300×600 dentro, para reutilizar el CRT 4:3 de SPEC 05. **No:** una proporción 1:2 propia.
- **Yes:** aspecto original (colores de piezas). **No:** recoloreado neón; **No:** tema claro/oscuro ni `localStorage`.
- **Yes:** solo teclado con aviso en táctil. **No:** controles táctiles ni sonido en este spec.
- **Yes:** Espacio arranca desde "PULSA ESPACIO" y luego es hard drop; "JUGAR DE NUEVO" arranca directo.
- **Yes:** score saturado a 999999 en el motor para respetar el CHECK de `scores`.
- **Yes:** `best` y `plays` de `tetris` estáticos (`0` y `'0'`), igual que ASTEROIDES.
- **Yes:** `color = 'yellow'` y `cat = 'PUZZLE'` para TETRIS, distinto del magenta de CAÍDA.

## Risks

| Riesgo                                                                              | Mitigación                                                              |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Strict Mode monta dos veces y deja dos bucles                                       | `destroy()` completo; criterio de salir y volver                       |
| Re-render de React en cada frame                                                    | `onStats` solo cuando cambia un valor                                  |
| Espacio activa el botón con foco (PAUSA/FIN)                                       | `preventDefault` y quitar el foco; criterio específico                |
| Al reanudar, el acumulador de caída hace caer la pieza de golpe                    | Reiniciar `lastTime` y `dropAccum` al reanudar; criterio específico |
| La generalización rompe Asteroides                                                 | Pasos G1–G5 con verificación tras cada uno; criterio de no regresión  |
| `playable` en la política RLS añade una subconsulta a `games` en cada insert  | Tabla de 10 filas; aceptable. Medir solo si crece                        |
| Estado de React sobrevive al volver (`cacheComponents`) y deja `saved` obsoleto | `ready` resetea `saved` y `saveError`, como en SPEC 06             |
| Puntuaciones falsas (sin anti-trampas)                                              | CHECKs de rango y formato; asumido y documentado, spec futuro            |
| Caché obsoleta tras guardar                                                        | `revalidateTag` con `expire: 0`; criterio específico                |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Anti-trampas, rate limit, moderación de nombres.
- `best` y `plays` calculados; leaderboard en detalle y home.
- Controles táctiles, gamepad, sonido.
- Hold piece, 7-bag, SRS, T-spins o cualquier mecánica nueva.
- Recolorear con tokens neón, tema claro/oscuro.
- Otros juegos (Arkanoid, etc.).
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
