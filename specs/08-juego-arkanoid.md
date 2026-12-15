# SPEC 08 — Juego Arkanoid

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07
> **Date:** 2026-12-15
> **Objective:** Añadir al catálogo el juego ARKANOID (id `arkanoid`), jugable en `/juegos/arkanoid/jugar`, portando `references/started-games/04-arkanoid/` a un módulo TypeScript con HUD, modal y leaderboard real en el Salón.

## Por qué existe este spec

SPEC 07 dejó el flujo generalizado (`games.playable`, `GAME_REGISTRY`, `score-board`, Salón con `realBoards`). Arkanoid es el tercer juego con motor real y solo hay que **añadir**: fila en `games`, motor, componente y entrada de registro. El original es JS vanilla con globals, `document.getElementById`, spritesheet PNG, 2 sonidos mp3, 5 niveles y overlay de pausa dibujado en el canvas con selector de nivel. Convive con BLOQUE BUSTER (arena simulada), que no cambia.

Modo: **solo añadir** (los hardcodes de `asteroides` solo quedan en migraciones históricas ya aplicadas; `lib/games/registry.ts` existe).

## Scope

**In:**

- Fila nueva `arkanoid` en `games` por migración (`position = 10`, `playable = true`), portada `cover-arkanoid` en `app/globals.css`.
- Motor `lib/games/arkanoid.ts` sin React: canvas, bucle, teclado, ratón, callbacks.
- Gameplay idéntico al original:
  - Paleta 81×14 px (y = 560), velocidad 400 px/s con `←`/`→`, y seguimiento del ratón (centrada en el cursor, acotada al canvas).
  - Pelota 16×16; velocidad base `vx = 200`, `vy = −300` multiplicada por la velocidad del nivel.
  - Rebotes en paredes izquierda, derecha y techo; rebote en la paleta (`vy > 0`, margen +8 px) que fuerza `vy` hacia arriba.
  - Bloques 64×24, origen x = 80, y = 80; 10 puntos por bloque; la pelota invierte `vy`; un bloque por frame.
  - Animación de explosión de 4 frames (150 ms) del spritesheet al destruir un bloque.
  - 3 vidas: la pelota que cae por debajo del canvas resta una vida y se recoloca sobre la paleta con la velocidad del nivel; a 0 vidas → `over`.
  - 5 niveles (`LEVELS`: parrilla 10×6, pirámide, ajedrez, filas con huecos, marco + cruz) con velocidades ×1.00, ×1.10, ×1.21, ×1.33, ×1.46; al limpiar el nivel se carga el siguiente conservando score y vidas.
  - Limpiar el nivel 5 → `over` (victoria; el modal muestra el score). Puntuación máxima posible: 208 bloques × 10 = 2080.
- Spritesheet y niveles portados: `public/games/arkanoid/spritesheet-breakout.png` y `levels` como módulo TS tipado (`lib/games/arkanoid-levels.ts`) con las constantes de sprites/explosiones.
- Componente cliente `components/games/arkanoid-canvas.tsx`.
- Entrada `arkanoid` en `GAME_REGISTRY` (`hud: { lives: true, lines: false }`, `initial: { score: 0, lives: 3, level: 1 }`).
- HUD React con puntuación, vidas y nivel; modal "FIN DEL JUEGO"; "JUGAR DE NUEVO".
- Pantalla inicial "PULSA ESPACIO" con controles (el original arrancaba directo); pausa con botón, `P`/`Esc` y automática.
- Canvas lógico 800×600 (4:3) escalado al CRT con `devicePixelRatio`; el ratón se convierte a coordenadas lógicas con `getBoundingClientRect`.
- Aviso "REQUIERE TECLADO" en táctil.
- Guardado real con `submitScore` y top 10 en la pestaña ARKANOID del Salón.

**Out of scope:**

- Auth, `user_id`, anti-trampas, rate limit, moderación de nombres.
- Sonido (los mp3 no se portan).
- Selector "Saltar al nivel" del overlay de pausa (atajo de desarrollo que falsearía scores) y overlay de pausa dibujado en canvas: la pausa la muestra el HUD React ("EN PAUSA").
- Texto "¡Completaste el juego!" y "GAME OVER" en el canvas: los cubre el modal.
- Controles táctiles y gamepad.
- Mecánicas nuevas (power-ups, ángulo de rebote según el punto de impacto, lanzar con Espacio), recolorear con tokens neón.
- `best`/`plays` calculados; leaderboard en detalle y home.
- BLOQUE BUSTER y los demás juegos con arena simulada.
- Tests automatizados.

## Data model

Migración `supabase/migrations/<timestamp>_arkanoid_game.sql`:

```sql
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('arkanoid', 'ARKANOID', 'Rompe el muro con la pelota y sobrevive a 5 niveles.',
   'Mueve la paleta con el ratón o las flechas y rebota la pelota para destruir todos los bloques. Cinco niveles con patrones distintos y una pelota cada vez más rápida. Tienes 3 vidas.',
   'ARCADE', 'cover-arkanoid', 'magenta', 0, '0', 10, true);
```

```ts
// lib/games/arkanoid.ts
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

export type ArkanoidGame = {
  pause(): void;
  resume(): void;
  end(): void; // botón FIN: fuerza "over"
  restart(): void; // partida nueva, directa a "playing"
  destroy(): void; // cancela rAF y quita listeners
};

export function createArkanoid(
  canvas: HTMLCanvasElement,
  callbacks: ArkanoidCallbacks,
): ArkanoidGame;
```

Convenciones:

- Todo el estado (paleta, pelota, bloques, explosiones, teclas, `lastTime`) vive dentro de la instancia; sin globals de módulo mutables. La carga del spritesheet se hace por instancia (`Image`), sin `document.createElement` global; el motor dibuja solo cuando la imagen está cargada.
- El canvas no dibuja puntuación, vidas, nivel, GAME OVER ni victoria; sí dibuja bloques, explosiones, paleta, pelota y "PULSA ESPACIO".
- La victoria (nivel 5 limpio) y el game over pasan a `over`; "estado interno win" no sale al exterior.
- Score ≤ 2080, dentro del CHECK 0–999999 de `scores`.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams`. La UI nueva (portada, aviso táctil, estilos del canvas) usa el skill `frontend-design`.

1. **Migración.** Fila `arkanoid` (`playable = true`, `position = 10`). `npm run db:push`, `npm run db:types`. Verificar: `select count(*) from games` = 11 y `select id from games where playable` = `asteroides`, `tetris`, `arkanoid`.
2. **Catálogo y portada.** Estilo `cover-arkanoid` en `app/globals.css`. Verificar: aparece en la biblioteca y `/juegos/arkanoid` carga (arena simulada mientras no esté en el registro).
3. **Assets y niveles.** Copiar `assets/spritesheet-breakout.png` a `public/games/arkanoid/`; `lib/games/arkanoid-levels.ts` con `LEVELS` tipado, `SPRITES` y `EXPLOSION_FRAMES`. Verificar: `npm run build`.
4. **Motor.** Portar `game.js` a `lib/games/arkanoid.ts` con `createArkanoid` y el contrato; quitar `getElementById`, `Audio`, overlays y selector de nivel; añadir estado `ready`. Verificar: `npm run build`.
5. **Componente.** `components/games/arkanoid-canvas.tsx` (client), patrón de `tetris-canvas.tsx`: motor en `useEffect`, `useEffectEvent` para callbacks, `destroy()` al desmontar, `gameRef`, aviso "REQUIERE TECLADO".
6. **Registro.** Entrada `arkanoid` en `lib/games/registry.ts`. Verificar: partida completa jugable; Asteroides, Tetris y los simulados igual.
7. **Teclado, ratón y pausa.** `P`/`Esc` alternan pausa; `preventDefault` en flechas y Espacio solo en `ready`/`playing`; el ratón solo mueve la paleta en `playing`; pausa en `visibilitychange` y `blur`; limpiar teclas al pausar; reiniciar `lastTime` al reanudar.
8. **Escalado y táctil.** Reutilizar la clase 4:3 del canvas con `devicePixelRatio` y redimensionado; aviso `@media (hover: none) and (pointer: coarse)`. Estilos en `app/globals.css`.
9. **Leaderboard.** Verificar que `submitScore` acepta `arkanoid` (vía `playable`) y que el Salón muestra su pestaña con `getTopScores("arkanoid", 10)` en `<Suspense>` (sin código nuevo si la generalización cubre el caso).
10. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `games` tiene 11 filas; `playable = true` solo en `asteroides`, `tetris` y `arkanoid`.
- [ ] `/juegos/arkanoid/jugar` muestra "PULSA ESPACIO" con los controles; nada se mueve hasta pulsarlo.
- [ ] `←`/`→` mueven la paleta (400 px/s) y el ratón la centra bajo el cursor sin salir del canvas; la página no hace scroll con flechas ni Espacio durante la partida.
- [ ] La pelota rebota en paredes, techo y paleta; al impactar un bloque lo destruye, invierte `vy` y suma 10 puntos (el HUD lo refleja); se ve la explosión de 4 frames.
- [ ] Solo se destruye un bloque por frame.
- [ ] Al caer la pelota se resta 1 vida y se recoloca sobre la paleta; el HUD parte de 3 vidas.
- [ ] Al limpiar un nivel se carga el siguiente con su patrón (pirámide, ajedrez, huecos, marco + cruz), el HUD sube de nivel y score y vidas se conservan; la pelota acelera ×1.10, ×1.21, ×1.33, ×1.46.
- [ ] Al perder las 3 vidas, al limpiar el nivel 5 o al pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] No existe selector de nivel ni overlay de pausa en el canvas.
- [ ] En el modal se puede escribir el nombre (incluidos espacios); con `ANA`, "GUARDAR PUNTUACIÓN" muestra `PUNTUACIÓN GUARDADA_` y existe una fila `player_name='ANA'`, `game_id='arkanoid'` con el score del HUD.
- [ ] Esa puntuación aparece en la pestaña ARKANOID de `/salon` sin vaciar caché a mano; orden `score desc`, máximo 10, empate: la más antigua primero.
- [ ] Con `scores` vacía para Arkanoid: "SIN PUNTUACIONES AÚN".
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica; con la BD inaccesible el modal muestra un error y permite reintentar.
- [ ] Un `insert` directo con la publishable key de score negativo, >999999 o `game_id` de juego no `playable` (p. ej. `bloque-buster`) es rechazado; `update`/`delete` rechazados.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, 3 vidas y nivel 1, directo a `playing`.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan el juego ("EN PAUSA"); al reanudar la pelota no salta.
- [ ] Tras PAUSA/REANUDAR con el ratón, Espacio no vuelve a pausar.
- [ ] El canvas mantiene 4:3 sin desbordar el CRT a 1440 px y 375 px; el ratón apunta bien con el canvas escalado; en emulación táctil aparece "REQUIERE TECLADO".
- [ ] Salir y volver no duplica bucle ni listeners (la velocidad de la pelota no cambia).
- [ ] El canvas no dibuja puntuación, vidas, nivel, GAME OVER ni victoria.
- [ ] No se reproduce ningún sonido.
- [ ] Asteroides, Tetris, BLOQUE BUSTER y los demás juegos con arena simulada se comportan igual que antes; el "GUARDAR PUNTUACIÓN" de los simulados sigue siendo mock.
- [ ] La biblioteca muestra 11 tarjetas, el chip `ARCADE` pasa de 4 a 5 y el Salón tiene 11 pestañas (sustituye las cifras 10 y 4 de SPEC 07).
- [ ] `/juegos/arkanoid` muestra título, descripción y leaderboard mock; la tarjeta usa `cover-arkanoid`.
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes:** juego nuevo con id `arkanoid`, `ARCADE` y `magenta`. **No:** sustituir BLOQUE BUSTER (mismo criterio que ROCAS/ASTEROIDES y CAÍDA/TETRIS).
- **Yes:** solo añadir sobre el registro de SPEC 07. **No:** abstraer más allá de `GameHandle`/`GameStats`.
- **Yes:** ratón + `←`/`→` como el original. **No:** controles táctiles.
- **Yes:** eliminar el selector de nivel de la pausa: permitiría puntuaciones falsas triviales. **No:** portarlo.
- **Yes:** victoria del nivel 5 = `over` y modal con el score. **No:** pantalla de victoria propia ni texto en el canvas.
- **Yes:** spritesheet original en `public/games/arkanoid/` y aspecto original. **No:** recoloreado neón.
- **Yes:** sonido fuera de alcance. **No:** portar los mp3 (autoplay, volumen, mute: spec propia).
- **Yes:** pantalla "PULSA ESPACIO" inicial como en los demás juegos; "JUGAR DE NUEVO" arranca directo. **No:** arrancar al cargar como el original.
- **Yes:** stats `{score, lives, level}` y HUD con vidas. **No:** línea de líneas.
- **Yes:** `best` y `plays` estáticos (`0` y `'0'`).
- **Yes:** física idéntica al original (rebote en paleta solo invierte `vy`). **No:** ángulo variable según el impacto.

## Risks

| Riesgo                                                                  | Mitigación                                                              |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Strict Mode monta dos veces y deja dos bucles/listeners                 | `destroy()` completo; criterio de salir y volver                       |
| Re-render de React en cada frame                                        | `onStats` solo cuando cambia un valor                                  |
| Espacio activa el botón con foco                                       | `preventDefault` y quitar foco; criterio específico                   |
| Spritesheet aún sin cargar al empezar                                  | Dibujar solo si la imagen está lista; no arrancar el juego sin ella     |
| Ratón desalineado al escalar el canvas (CSS + HiDPI)                   | Convertir con `getBoundingClientRect` a coordenadas lógicas; criterio |
| Pelota atraviesa bloques/paleta con `dt` grande tras pausa o pestaña | Reiniciar `lastTime` al reanudar; limitar `dt` máximo               |
| Estado de React sobrevive al volver (`cacheComponents`)               | `ready` resetea `saved` y `saveError`, como en SPEC 06             |
| Puntuaciones falsas (sin anti-trampas)                                  | CHECKs de rango/formato; asumido, spec futura                            |
| Pelota atrapada en bucle horizontal infinito (física original)         | Se mantiene fiel al original; fuera de alcance                           |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Anti-trampas, rate limit, moderación de nombres.
- Sonido y efectos.
- Power-ups, ángulos de rebote, lanzamiento con Espacio, niveles nuevos.
- Controles táctiles, gamepad.
- `best` y `plays` calculados; leaderboard en detalle y home.
- Sustituir o tocar BLOQUE BUSTER y otros juegos simulados.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
