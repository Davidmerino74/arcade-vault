# SPEC 10 — Juego MENSAJERO NEÓN (variante A: distritos con vidas)

> **Status:** Aprobado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 09
> **Date:** 2026-12-16
> **Objective:** Añadir al catálogo el juego MENSAJERO NEÓN (id `mensajero-neon`), jugable en `/juegos/mensajero-neon/jugar`, creado desde cero con arte y sonido generados por código, con HUD, modal y leaderboard real en el Salón.

## Por qué existe este spec

Tema de la jam: "CRUCE TRÁFICO — cruzas carriles de tráfico y ríos con troncos hasta bahías de meta; puntos por fila, bahía y tiempo". El juego es original: KIP, un robot mensajero monorrueda, cruza una ciudad portuaria de neón (avenidas y canales de una serrería) para dejar paquetes en bahías de carga. Esta variante es la de **supervivencia**: 3 vidas, un reloj por entrega y distritos cada vez más rápidos. Convive con RANARIA (`ranaria`, arena simulada), que no cambia.

Modo: **solo añadir** (`games.playable`, `GAME_REGISTRY`, `score-board` y `realBoards` ya existen).

## Scope

**In:**

- Fila nueva `mensajero-neon` en `games` por migración (`position = 12`, `playable = true`), portada `cover-mensajero-neon` en `app/globals.css`.
- Motor `lib/games/mensajero-neon.ts` sin React: canvas, bucle, teclado, callbacks.
- Rejilla 16×12 celdas de 40 px (canvas lógico 640×480, 4:3). Fila 0: bahías. Filas 1–10: avenidas, canales y aceras. Fila 11: salida. KIP sale de la columna 8, fila 11.
- Movimiento por saltos de 1 celda (110 ms), con 1 salto en cola. No se sale por los laterales saltando ni por debajo de la fila 11.
- 4 bahías de 2 celdas por distrito. Saltar a un muro de la fila 0 o a una bahía ya ocupada se bloquea sin penalización.
- 3 distritos propios (filas de arriba abajo: C = canal, A = avenida, S = acera segura):

| Distrito          | Filas 1–10         | Bahías (columna izquierda) |
| ----------------- | ------------------- | --------------------------- |
| 1 El Muelle       | C C S A A S C S A A | 1, 4, 10, 13                |
| 2 Línea Tranvía | A S C C A A S C A A | 0, 4, 9, 14                 |
| 3 La Serrería    | C A C S A C C S A A | 2, 5, 9, 12                 |

- Carriles (fila: dirección, velocidad px/s, largo/hueco en celdas):
  - Distrito 1: 1: ← 45 3/2; 2: → 60 4/3; 4: ← 80 2/4; 5: → 60 1/3; 7: ← 50 2/2; 9: → 70 2/5; 10: ← 55 1/4.
  - Distrito 2: 1: → 130 4/7; 3: → 55 3/3; 4: ← 70 2/2; 5: ← 90 2/4; 6: → 75 1/3; 8: → 45 3/2; 9: ← 100 4/8; 10: → 65 2/4.
  - Distrito 3: 1: → 65 3/3; 2: ← 110 2/5; 3: ← 80 2/3; 5: → 95 1/3; 6: → 50 4/3; 7: ← 70 3/3; 9: ← 85 2/4; 10: → 70 1/3.
- Vehículos: patinete (1 celda), furgón o barredora (2), tranvía (4). En canales: palés (2 celdas) y troncos (3 o 4).
- Muerte: tocar un vehículo (caja de KIP 24×24 px), aterrizar en agua sin apoyo, ser arrastrado fuera del canvas o agotar el reloj.
- 3 vidas. Reloj de **30 s por entrega**; se reinicia al reaparecer y tras cada entrega.
- Puntuación:
  - +10 por cada fila nueva alcanzada en el intento (máx. 110, incluida la de bahías).
  - +100 por entrega en una bahía.
  - +5 por cada segundo entero restante al entregar.
  - +500 al llenar las 4 bahías del distrito.
- Al completar un distrito se carga el siguiente (1→2→3→1…). Nivel = distritos completados + 1. Desde la segunda vuelta las velocidades se multiplican por `min(1.6, 1 + 0.12 × vuelta)`.
- Game over al perder la tercera vida. Sin victoria.
- Sonido propio sintetizado con Web Audio (sin ficheros), volumen 0.15: salto (420→520 Hz, 60 ms), entrega (523, 659, 784 Hz, 80 ms cada una), atropello (ruido, 200 ms), chapuzón (300→80 Hz, 250 ms), distrito completo (4 notas ascendentes), fin (3 notas descendentes), tic en los últimos 5 s (880 Hz, 40 ms). Tecla `M` silencia o reactiva.
- Arte por código: fondo azul noche, KIP magenta con antena y paquete, vehículos con faros, agua con líneas animadas, troncos y palés, bahías con persiana y luz verde al ocuparse.
- Componente cliente `components/games/mensajero-neon-canvas.tsx`.
- Entrada `mensajero-neon` en `GAME_REGISTRY` (`hud: { lives: true, lines: false, time: true }`, `initial: { score: 0, lives: 3, level: 1, time: 30 }`); `GameStats` gana `time?: number` y `hud` gana `time?: boolean` (opcionales). El HUD muestra PUNTOS, VIDAS, NIVEL y TIEMPO.
- Modal "FIN DEL JUEGO", "JUGAR DE NUEVO".
- Pantalla inicial "PULSA ESPACIO" con controles; pausa con botón, `P`/`Esc` y automática.
- Controles: `←↑→↓` y `W A S D` saltan; `M` sonido.
- Canvas escalado al CRT con `devicePixelRatio`; aviso "REQUIERE TECLADO" en táctil.
- Guardado real con `submitScore` y top 10 en la pestaña MENSAJERO NEÓN del Salón.

**Out of scope:**

- Auth, `user_id`, anti-trampas, rate limit, moderación de nombres.
- Música de fondo, ficheros de audio, control de volumen en la UI.
- Controles táctiles y gamepad.
- Power-ups, enemigos que persiguen, 2 jugadores, editor de niveles.
- `best`/`plays` calculados; leaderboard en detalle y home.
- RANARIA y los demás juegos con arena simulada.
- Tests automatizados.

## Data model

Migración `supabase/migrations/<timestamp>_mensajero_neon_game.sql`:

```sql
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('mensajero-neon', 'MENSAJERO NEÓN', 'Cruza avenidas y canales y entrega a tiempo.',
   'Guía a KIP, el robot mensajero, entre el tráfico y sobre los troncos de los canales hasta las bahías de carga. Puntúas por cada fila avanzada, cada entrega y tu rapidez. Muévete con las flechas o WASD.',
   'ARCADE', 'cover-mensajero-neon', 'magenta', 0, '0', 12, true);
```

Política de scores: no se crea ninguna nueva. `scores_insert_playable` (SPEC 07) acepta el juego al tener `playable = true`.

```ts
// lib/games/mensajero-neon.ts
export type MensajeroStatus = "ready" | "playing" | "paused" | "over";

export type MensajeroStats = {
  score: number;
  lives: number;
  level: number;
  time: number; // segundos enteros restantes
};

export type MensajeroCallbacks = {
  onStats: (stats: MensajeroStats) => void; // solo cuando cambia algún valor
  onStatus: (status: MensajeroStatus) => void; // en cada transición
};

export type MensajeroGame = {
  pause(): void;
  resume(): void;
  end(): void; // botón FIN: fuerza "over"
  restart(): void; // partida nueva, directa a "playing"
  destroy(): void; // cancela rAF, quita listeners y cierra AudioContext
};

export function createMensajero(
  canvas: HTMLCanvasElement,
  callbacks: MensajeroCallbacks,
): MensajeroGame;
```

`lib/games/mensajero-neon-levels.ts` exporta los 3 distritos tipados (`rows`, `lanes`, `bays`).

Convenciones:

- Todo el estado (posición, carriles, reloj, vidas, cola de salto, audio) vive en la instancia; sin globals mutables.
- Bucle `requestAnimationFrame` con `dt` máximo 50 ms; se reinicia `lastTime` al reanudar.
- El canvas no dibuja puntuación, vidas, nivel, tiempo ni GAME OVER; sí el escenario, KIP, bahías y "PULSA ESPACIO".
- Estados internos (`dead`, transición de distrito) no salen al exterior.
- Score: máximo por distrito = 4 × (110 + 100 + 150) + 500 = 1940. Se acota con `Math.min(999999, score)`.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams`. La UI nueva (portada, aviso táctil, estilos del canvas, stat TIEMPO del HUD) usa el skill `frontend-design`.

1. **Migración.** Fila `mensajero-neon`. `npm run db:push`, `npm run db:types`. Verificar: `select count(*) from games` = 13 y 5 juegos `playable`.
2. **Catálogo y portada.** Estilo `cover-mensajero-neon` en `app/globals.css`. Verificar: aparece en la biblioteca y `cover-rana` sigue igual.
3. **Niveles.** `lib/games/mensajero-neon-levels.ts` con los 3 distritos. Verificar: cada distrito tiene 10 filas, un carril por cada fila C o A y 4 bahías sin solaparse.
4. **Motor.** `lib/games/mensajero-neon.ts`: carriles, saltos, colisiones, arrastre, reloj, puntuación, distritos. Verificar: `npm run build`.
5. **Sonido.** Sintetizador dentro del motor; `AudioContext` se crea en la primera pulsación de Espacio; `M` silencia. Verificar: cada evento suena y sin Web Audio el juego sigue funcionando.
6. **Componente.** `components/games/mensajero-neon-canvas.tsx` (client): motor en `useEffect`, `useEffectEvent` para callbacks, `destroy()` al desmontar, `gameRef`, aviso "REQUIERE TECLADO".
7. **Registro y HUD.** Entrada en `lib/games/registry.ts`; `time` en `GameStats` y `hud`; `components/game-player.tsx` muestra TIEMPO cuando `hud.time`. Verificar: los demás juegos no muestran TIEMPO.
8. **Teclado y pausa.** `P`/`Esc`; `preventDefault` en flechas y Espacio solo en `ready`/`playing`; pausa en `visibilitychange` y `blur`; limpiar cola de salto al pausar.
9. **Escalado y táctil.** Clase 4:3 con `devicePixelRatio`; aviso `@media (hover: none) and (pointer: coarse)`.
10. **Leaderboard.** Verificar que `submitScore` acepta `mensajero-neon` y que el Salón muestra su pestaña con `getTopScores("mensajero-neon", 10)` en `<Suspense>`.
11. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `games` tiene 13 filas; `playable = true` solo en `asteroides`, `tetris`, `arkanoid`, `snake` y `mensajero-neon`.
- [ ] `/juegos/mensajero-neon/jugar` muestra "PULSA ESPACIO" con los controles; nada se mueve ni suena hasta pulsarlo.
- [ ] `←↑→↓` y `W A S D` saltan 1 celda; la página no hace scroll con flechas ni Espacio durante la partida.
- [ ] La partida empieza en el distrito 1 con 0 puntos, 3 vidas, nivel 1 y 30 s.
- [ ] Los carriles respetan dirección, velocidad, largo y hueco de la tabla y reaparecen por el lado contrario.
- [ ] Sobre un tronco o palé KIP es arrastrado; en agua sin apoyo, fuera del canvas, contra un vehículo o con el reloj a 0 pierde 1 vida y reaparece en la salida con 30 s.
- [ ] Cada fila nueva suma 10; retroceder y volver no suma otra vez en el mismo intento.
- [ ] Entregar suma 100 + 5 × segundos restantes y marca la bahía; un muro o una bahía ocupada bloquean el salto sin penalizar.
- [ ] Llenar las 4 bahías suma 500, sube el nivel y carga el siguiente distrito; tras el 3 vuelve el 1 con velocidad ×1.12.
- [ ] Suenan salto, entrega, atropello, chapuzón, distrito, fin y tic de los últimos 5 s; `M` los silencia y los reactiva; en pausa no suena nada.
- [ ] Al perder la tercera vida o pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios y la letra M); con `ANA`, "GUARDAR PUNTUACIÓN" muestra `PUNTUACIÓN GUARDADA_` y existe fila `player_name='ANA'`, `game_id='mensajero-neon'` con ese score.
- [ ] La puntuación aparece en la pestaña MENSAJERO NEÓN de `/salon` sin vaciar caché a mano; orden `score desc`, máximo 10, empate: la más antigua primero.
- [ ] Con `scores` vacía para el juego: "SIN PUNTUACIONES AÚN".
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica; con la BD inaccesible el modal muestra error y permite reintentar.
- [ ] Un `insert` directo con la publishable key de score negativo, >999999 o `game_id` no `playable` (p. ej. `ranaria`) es rechazado; `update`/`delete` rechazados.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, 3 vidas, nivel 1 y 30 s, directo a `playing`.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan juego y reloj ("EN PAUSA"); al reanudar no hay salto.
- [ ] Tras PAUSA/REANUDAR con el ratón, Espacio no vuelve a pausar.
- [ ] Canvas 4:3 sin desbordar el CRT a 1440 px y 375 px; en emulación táctil aparece "REQUIERE TECLADO".
- [ ] Salir y volver no duplica bucle, listeners ni sonidos.
- [ ] El canvas no dibuja puntuación, vidas, nivel, tiempo ni GAME OVER.
- [ ] Los demás juegos (incluidos RANARIA y SNAKE) se comportan igual que antes.
- [ ] La biblioteca muestra 13 tarjetas, el chip `ARCADE` pasa de 6 a 7 y el Salón tiene 13 pestañas (sustituye las cifras 12 y 6 de SPEC 09).
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes:** juego nuevo `mensajero-neon`, `ARCADE`, `magenta` (color menos representado). **No:** convertir o sustituir RANARIA.
- **Yes:** personaje, distritos y disposición propios, con canales y avenidas intercalados. **No:** recrear personajes, niveles o aspecto de juegos existentes.
- **Yes:** 3 vidas y reloj de 30 s por entrega. **No:** reloj global.
- **Yes:** arte y sonido por código. **No:** spritesheets ni mp3.
- **Yes:** muros de bahía que bloquean. **No:** muerte por fallar la bahía.
- **Yes:** `time` como campo opcional en HUD. **No:** dibujar el reloj en el canvas.
- **Yes:** carriles deterministas. **No:** tráfico aleatorio.
- **Yes:** `best` y `plays` estáticos (`0` y `'0'`).

## Risks

| Riesgo                                                    | Mitigación                                                |
| --------------------------------------------------------- | ---------------------------------------------------------- |
| Strict Mode monta dos veces y deja dos bucles/listeners   | `destroy()` completo; criterio de salir y volver         |
| Re-render de React en cada frame                          | `onStats` solo al cambiar (`time` en segundos enteros) |
| Espacio activa el botón con foco                         | `preventDefault` y quitar foco                           |
| Autoplay bloqueado por el navegador                       | `AudioContext` creado o reanudado tras la primera tecla  |
| Colisiones injustas en el borde de la celda               | Caja de 24×24 px; apoyo en agua según el centro de KIP   |
| `M` se activa al escribir el nombre                     | Atajos solo en `ready`/`playing`/`paused`            |
| Carril imposible de cruzar al acelerar                    | Factor de velocidad limitado a 1.6                         |
| Estado de React sobrevive al volver (`cacheComponents`) | `ready` resetea `saved` y `saveError`                |
| Puntuaciones falsas (sin anti-trampas)                    | CHECKs de rango/formato; asumido, spec futura              |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Anti-trampas, rate limit, moderación de nombres.
- Música y ajustes de volumen.
- Controles táctiles, gamepad, 2 jugadores.
- Power-ups, más distritos, editor de niveles.
- `best` y `plays` calculados; leaderboard en detalle y home.
- Tocar RANARIA u otros juegos simulados.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
