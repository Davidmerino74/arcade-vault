# Patrón de un juego real en Arcade Vault

Fuente: SPEC 05 (motor) + SPEC 06 (leaderboard). Verifica que los ficheros siguen existiendo antes de citarlos en una spec.

## Mapa de ficheros (estado tras SPEC 06)

| Responsabilidad                                                                                            | Fichero                                                                           |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Catálogo (tipos, `CATS`, `seededScores`)                                                                   | `lib/games.ts`                                                                    |
| Lectura catálogo (`getGames`, `getGame`; `"use cache"`, tag `games`)                                       | `lib/data/games.ts`                                                               |
| Top de puntuaciones (`getTopScores`; `"use cache"`, tag `scores:<id>`, orden `score desc, created_at asc`) | `lib/data/scores.ts`                                                              |
| Cliente Supabase sin cookies para lecturas/escrituras públicas                                             | `lib/supabase/public.ts`                                                          |
| Tipos generados (`npm run db:types`)                                                                       | `lib/supabase/database.types.ts`                                                  |
| Motor del juego (TS, sin React)                                                                            | `lib/games/<id>.ts` (ej. `asteroids.ts`)                                          |
| Montaje del motor en el CRT (client)                                                                       | `components/games/<id>-canvas.tsx`                                                |
| Reproductor: HUD, pausa, FIN, modal "FIN DEL JUEGO", guardar                                               | `components/game-player.tsx`                                                      |
| Server Action `submitScore`                                                                                | `app/juegos/[id]/jugar/actions.ts`                                                |
| Tabla del Salón con datos reales (Server Component)                                                        | `components/asteroids-board.tsx`                                                  |
| Tabla visual reutilizable                                                                                  | `components/hall-board.tsx`                                                       |
| Pestañas del Salón                                                                                         | `components/hall-of-fame.tsx`, `app/salon/page.tsx`                               |
| Migraciones                                                                                                | `supabase/migrations/<timestamp>_*.sql`                                           |
| Estilos portada y canvas 4:3                                                                               | `app/globals.css` (`.cover-<id>`, bloque `asteroides: canvas 4:3 dentro del CRT`) |

## Hardcodes de `asteroides` a generalizar (la primera vez)

- `components/game-player.tsx`: `isAsteroids = id === "asteroides"`, import directo de `AsteroidsCanvas` y tipos del motor.
- `app/juegos/[id]/jugar/actions.ts`: `gameId !== "asteroides"`.
- `components/hall-of-fame.tsx`: `REAL_GAME_ID = "asteroides"` y prop `realBoard` único.
- `app/salon/page.tsx` + `components/asteroids-board.tsx`: tabla fija a `asteroides`.
- Migración `20261215120000_games_and_scores.sql`: política `scores_insert_asteroides` (`game_id = 'asteroides'`).

Solución acordada: columna `games.playable boolean not null default false`; política de insert `game_id in (select id from public.games where playable)`; `submitScore` valida contra `games.playable`; registro cliente `lib/games/registry.ts` (`id → { Canvas, … }`); Salón con `realBoards: Record<string, ReactNode>`; `asteroids-board.tsx` → `score-board.tsx` con prop `gameId`.

## Contrato mínimo del motor (sin abstracción mayor)

```ts
export type XStatus = "ready" | "playing" | "paused" | "over";
export type XStats = { score: number; lives: number; level: number }; // ampliable por juego
export type XCallbacks = {
  onStats: (s: XStats) => void; // solo cuando cambia un valor
  onStatus: (s: XStatus) => void; // en cada transición
};
export type XGame = {
  pause(): void;
  resume(): void;
  end(): void;
  restart(): void;
  destroy(): void;
  press(code: TouchButton["code"], repeat?: boolean): void; // botones táctiles
  release(code: TouchButton["code"]): void;
};
export function createX(canvas: HTMLCanvasElement, cb: XCallbacks): XGame;
```

Convenciones del motor:

- Estado dentro de la instancia; ningún global de módulo mutable.
- `destroy()` cancela `requestAnimationFrame`, quita listeners (`keydown`, `keyup`, `blur`, `visibilitychange`, `resize`) y observers.
- `restart()` va directo a `playing`; la pantalla inicial "PULSA ESPACIO" solo en la primera partida.
- Pausa automática en `visibilitychange` (oculta) y `blur`; no se reanuda sola; al reanudar se reinicia `lastTime`; al pausar se limpian teclas pulsadas.
- `preventDefault` en flechas/Espacio solo en `ready` y `playing` (el modal necesita escribir). Espacio no activa botones con foco.
- Canvas lógico fijo (el original), escalado al CRT en 4:3 con `devicePixelRatio`.
- El canvas no dibuja puntuación, vidas, nivel ni GAME OVER: lo hace el HUD/modal de React.
- Estados internos (p. ej. `dead`) no salen al exterior.

Componente canvas: `useEffect` crea el motor, `useEffectEvent` para callbacks (sin recrear), `destroy()` al desmontar, expone la instancia por `gameRef`, devuelve solo el `<canvas>` (sin avisos táctiles).

## Controles táctiles (SPEC 11, obligatorios)

- `GameEntry.touch: readonly TouchButton[]` en `lib/games/registry.ts`: `code`, `ariaLabel`, `zone` (`pad` = cruceta, solo flechas; `action` = botones, con `slot` `a`/`b` y `label` como rótulo), `repeat?` (repite al mantener). Máximo dos acciones: A (magenta, principal) y B (cian). `components/games/touch-controls.tsx` pinta siempre el gamepad completo (SPEC 12) y apaga lo no listado; no se crean botones propios por juego.
- `XGame` es alias de `GameHandle`. Teclado y `press`/`release` comparten `handlePress`/`handleRelease`; `press` solo actúa en `ready`/`playing`; `preventDefault` se queda en el listener DOM. Sin `KeyboardEvent` sintéticos.
- Inicio: tocar el canvas en `ready` equivale a `Space` (ya lo hace `game-player.tsx`). Con `matchMedia(TOUCH_QUERY)` (`lib/games/touch.ts`) el canvas dibuja "TOCA PARA EMPEZAR" y omite la ayuda de teclado.
- Si hay puntero sobre el canvas: Pointer Events (`pointerdown`/`pointermove`, no `mouse*`) y `touch-action: none`.
- Layout: pantalla sin scroll en 375×667 y 667×375 (ya resuelto en `app/globals.css`); en horizontal la cruceta cabe en 3 columnas de 56 px y las acciones en una columna.

## Leaderboard (SPEC 06)

- `games`: `id, title, short, long, cat, cover, color, best, plays, position` (+`playable` tras generalizar). Nueva fila → `position = max+1`.
- `scores`: `id uuid, game_id fk, player_name ~ '^[A-Z0-9_ ]{1,12}$', score 0..999999, created_at`; índice `(game_id, score desc, created_at)`. RLS: select público; insert anon/authenticated solo para juegos jugables; sin update/delete.
- Server Action: valida (id jugable, nombre normalizado `trim().toUpperCase()` + regex, entero en rango), inserta con `createPublicClient()`, `revalidateTag(\`scores:${id}\`, { expire: 0 })`. Devuelve `invalid`/`failed` sin lanzar.
- Modal: botón deshabilitado mientras envía y tras `ok`; error en rojo reintentable; "ready" resetea `saved`/`saveError` (con `cacheComponents` el estado de React sobrevive al volver).
- Salón: pestaña del juego con `getTopScores(id, 10)` dentro de `<Suspense>`; vacío → "SIN PUNTUACIONES AÚN".
- Pendiente fuera de alcance: auth/`user_id`, anti-trampas, rate limit, moderación, `best`/`plays` calculados, leaderboard en detalle/home.

## Checklist de port desde JS vanilla (`references/started-games/*`)

1. Globals (`let player`, `score`, …) → campos de la instancia dentro de `createX`.
2. `requestAnimationFrame` con id guardado y `cancelAnimationFrame` en `destroy()`.
3. `document.getElementById` / DOM propio → eliminar; canvas recibido por argumento. HUD y overlays → React.
4. Reinicio con Espacio en game over → quitar (lo hace "JUGAR DE NUEVO").
5. Assets (`spritesheet`, sonidos, `levels.js`) → `public/games/<id>/` o módulo TS tipado. Sonido: fuera de alcance salvo decisión expresa.
6. Tetris/Arkanoid traen `CLAUDE.md`/`specs/` propias: úsalas para inventariar reglas, no copies su estructura.
7. Los puntos máximos del juego deben caber en 999999 o se decide otra cosa en la spec.

## Antes de implementar (poner en cada spec)

Leer en `node_modules/next/dist/docs/`: Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions, `generateStaticParams`. UI nueva con el skill `frontend-design`. Cierre: `npm run lint` y `npm run build`.
