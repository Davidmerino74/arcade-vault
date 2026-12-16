# SPEC 10 — Juego MENSAJERO NEÓN (variante B: turno contrarreloj)

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 09
> **Date:** 2026-12-16
> **Objective:** Añadir al catálogo el juego MENSAJERO NEÓN (id `mensajero-neon`), jugable en `/juegos/mensajero-neon/jugar`, creado desde cero con arte y sonido generados por código, con HUD, modal y leaderboard real en el Salón.

## Por qué existe este spec

Tema de la jam: "CRUCE TRÁFICO — cruzas carriles de tráfico y ríos con troncos hasta bahías de meta; puntos por fila, bahía y tiempo". KIP, un robot mensajero monorrueda, cruza una ciudad portuaria de neón para dejar paquetes en bahías de carga. Esta variante es un **turno contrarreloj**: no hay vidas, solo un reloj global que sube al entregar y baja con cada golpe, y una bahía URGENTE que rota y vale el triple. Convive con RANARIA (arena simulada), que no cambia.

Modo: **solo añadir** (`games.playable`, `GAME_REGISTRY`, `score-board` y `realBoards` ya existen).

## Scope

**In:**

- Fila nueva `mensajero-neon` en `games` por migración (`position = 12`, `playable = true`), portada `cover-mensajero-neon` en `app/globals.css`.
- Motor `lib/games/mensajero-neon.ts` sin React: canvas, bucle, teclado, callbacks.
- Rejilla 16×12 celdas de 40 px (canvas lógico 640×480, 4:3). Fila 0: bahías. Filas 1–10: avenidas, canales y aceras. Fila 11: salida. KIP sale de la columna 8, fila 11.
- Movimiento por saltos de 1 celda (110 ms), con 1 salto en cola. No se sale por los laterales saltando ni por debajo de la fila 11.
- 4 bahías de 2 celdas por distrito. Saltar a un muro o a una bahía ocupada se bloquea sin penalización.
- 3 distritos propios (C = canal, A = avenida, S = acera segura):

| Distrito        | Filas 1–10          | Bahías (columna izquierda) |
| --------------- | ------------------- | -------------------------- |
| 1 El Muelle     | C C S A A S C S A A | 1, 4, 10, 13               |
| 2 Línea Tranvía | A S C C A A S C A A | 0, 4, 9, 14                |
| 3 La Serrería   | C A C S A C C S A A | 2, 5, 9, 12                |

- Carriles (fila: dirección, velocidad px/s, largo/hueco en celdas):
  - Distrito 1: 1: ← 45 3/2; 2: → 60 4/3; 4: ← 80 2/4; 5: → 60 1/3; 7: ← 50 2/2; 9: → 70 2/5; 10: ← 55 1/4.
  - Distrito 2: 1: → 130 4/7; 3: → 55 3/3; 4: ← 70 2/2; 5: ← 90 2/4; 6: → 75 1/3; 8: → 45 3/2; 9: ← 100 4/8; 10: → 65 2/4.
  - Distrito 3: 1: → 65 3/3; 2: ← 110 2/5; 3: ← 80 2/3; 5: → 95 1/3; 6: → 50 4/3; 7: ← 70 3/3; 9: ← 85 2/4; 10: → 70 1/3.
- Vehículos: patinete (1 celda), furgón o barredora (2), tranvía (4). En canales: palés (2) y troncos (3 o 4).
- Sin vidas. **Reloj de turno: 60 s** al empezar, máximo 99 s.
- Golpe (vehículo, agua sin apoyo o arrastre fuera del canvas): −5 s, 1 s de parpadeo en la salida y reaparición.
- Entregar suma `max(0, 9 − nivel)` s: 8 s en nivel 1, 0 s desde nivel 9, así el turno siempre termina.
- Batería: 1 por distrito, en una celda aleatoria de una acera segura; recogerla suma 5 s (solo niveles 1–8).
- Bahía **URGENTE**: una de las libres, marcada en amarillo; cambia cada 10 s y al entregar.
- Puntuación:
  - +10 por cada fila nueva alcanzada en el intento (máx. 110).
  - +150 por entrega; +450 si es en la bahía URGENTE (en lugar de 150).
  - Rapidez: `max(0, 100 − 10 × segundos enteros del intento)` al entregar.
  - +500 al llenar las 4 bahías.
- Nivel = distritos completados + 1; distritos 1→2→3→1…, velocidades × `min(1.6, 1 + 0.12 × vuelta)`.
- Game over cuando el reloj llega a 0.
- Sonido propio sintetizado con Web Audio, volumen 0.15: salto (420→520 Hz, 60 ms), entrega (523, 659, 784 Hz), entrega urgente (la misma más 1047 Hz), atropello (ruido, 200 ms), chapuzón (300→80 Hz, 250 ms), batería (660→990 Hz, 90 ms), distrito (4 notas ascendentes), fin (3 descendentes), tic en los últimos 10 s (880 Hz, 40 ms). `M` silencia o reactiva.
- Arte por código: fondo azul noche, KIP magenta con antena y paquete, vehículos con faros, agua animada, troncos, palés, bahías con persiana y rótulo URGENTE.
- Componente cliente `components/games/mensajero-neon-canvas.tsx`.
- Entrada `mensajero-neon` en `GAME_REGISTRY` (`hud: { lives: false, lines: false, time: true, deliveries: true }`, `initial: { score: 0, level: 1, time: 60, deliveries: 0 }`); `GameStats` gana `time?` y `deliveries?: number`, `hud` gana `time?` y `deliveries?: boolean` (opcionales). El HUD muestra PUNTOS, NIVEL, TIEMPO y ENTREGAS.
- Modal "FIN DEL JUEGO", "JUGAR DE NUEVO".
- Pantalla inicial "PULSA ESPACIO" con controles; pausa con botón, `P`/`Esc` y automática.
- Controles: `←↑→↓` y `W A S D`; `M` sonido.
- Canvas escalado al CRT con `devicePixelRatio`; aviso "REQUIERE TECLADO" en táctil.
- Guardado real con `submitScore` y top 10 en la pestaña MENSAJERO NEÓN del Salón.

**Out of scope:**

- Auth, `user_id`, anti-trampas, rate limit, moderación de nombres.
- Música de fondo, ficheros de audio, control de volumen en la UI.
- Controles táctiles y gamepad.
- Vidas, otros power-ups, 2 jugadores, editor de niveles.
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
  level: number;
  time: number; // segundos enteros restantes del turno
  deliveries: number;
};

export type MensajeroCallbacks = {
  onStats: (stats: MensajeroStats) => void; // solo cuando cambia algún valor
  onStatus: (status: MensajeroStatus) => void; // en cada transición
};

export type MensajeroGame = {
  pause(): void;
  resume(): void;
  end(): void;
  restart(): void;
  destroy(): void; // cancela rAF, quita listeners y cierra AudioContext
};

export function createMensajero(
  canvas: HTMLCanvasElement,
  callbacks: MensajeroCallbacks,
): MensajeroGame;
```

`lib/games/mensajero-neon-levels.ts` exporta los 3 distritos tipados (`rows`, `lanes`, `bays`).

Convenciones:

- Todo el estado (posición, carriles, relojes, bahía urgente, batería, audio) vive en la instancia; sin globals mutables.
- Bucle `requestAnimationFrame` con `dt` máximo 50 ms; todos los temporizadores (turno, intento, urgente) avanzan con `dt`, no con `setTimeout`.
- El canvas no dibuja puntuación, nivel, tiempo, entregas ni GAME OVER; sí escenario, KIP, bahías, URGENTE, batería y "PULSA ESPACIO".
- Estados internos (parpadeo, transición) no salen al exterior.
- Score: máximo por distrito = 4 × (110 + 450 + 100) + 500 = 3140. El turno es finito (sin tiempo extra desde el nivel 9) y se acota con `Math.min(999999, score)`.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams`. La UI nueva (portada, aviso táctil, estilos del canvas, stats TIEMPO y ENTREGAS) usa el skill `frontend-design`.

1. **Migración.** Fila `mensajero-neon`. `npm run db:push`, `npm run db:types`. Verificar: `select count(*) from games` = 13 y 5 juegos `playable`.
2. **Catálogo y portada.** Estilo `cover-mensajero-neon`. Verificar: aparece en la biblioteca y `cover-rana` sigue igual.
3. **Niveles.** `lib/games/mensajero-neon-levels.ts`. Verificar: 10 filas, un carril por fila C o A y 4 bahías sin solaparse.
4. **Motor base.** `lib/games/mensajero-neon.ts`: carriles, saltos, colisiones, arrastre, distritos. Verificar: `npm run build`.
5. **Turno.** Reloj global, penalización, bonus de tiempo, batería, bahía URGENTE, puntuación y entregas. Verificar: el turno termina a 0 s.
6. **Sonido.** Sintetizador en el motor; `AudioContext` en la primera pulsación de Espacio; `M` silencia. Verificar: cada evento suena y sin Web Audio el juego funciona.
7. **Componente.** `components/games/mensajero-neon-canvas.tsx`: `useEffect`, `useEffectEvent`, `destroy()`, `gameRef`, aviso táctil.
8. **Registro y HUD.** Entrada en `lib/games/registry.ts`; `time` y `deliveries` en `GameStats`/`hud`; `components/game-player.tsx` muestra TIEMPO y ENTREGAS; `lives: false` oculta vidas.
9. **Teclado y pausa.** `P`/`Esc`; `preventDefault` en flechas y Espacio solo en `ready`/`playing`; pausa en `visibilitychange` y `blur`.
10. **Escalado y táctil.** Clase 4:3, HiDPI, aviso `@media (hover: none) and (pointer: coarse)`.
11. **Leaderboard.** `submitScore` acepta `mensajero-neon`; pestaña del Salón con `getTopScores("mensajero-neon", 10)` en `<Suspense>`.
12. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `games` tiene 13 filas; `playable = true` solo en `asteroides`, `tetris`, `arkanoid`, `snake` y `mensajero-neon`.
- [ ] `/juegos/mensajero-neon/jugar` muestra "PULSA ESPACIO" con controles; nada se mueve ni suena hasta pulsarlo.
- [ ] `←↑→↓` y `W A S D` saltan 1 celda; la página no hace scroll con flechas ni Espacio durante la partida.
- [ ] La partida empieza con 0 puntos, nivel 1, 60 s y 0 entregas; el HUD no muestra vidas.
- [ ] Atropello, agua sin apoyo o arrastre fuera del canvas restan 5 s y reaparece en la salida tras 1 s.
- [ ] Entregar suma 8 s en nivel 1, `9 − nivel` en los siguientes y 0 desde nivel 9; el reloj no supera 99 s.
- [ ] Hay 1 batería por distrito en una acera segura que suma 5 s; no aparece desde el nivel 9.
- [ ] La bahía URGENTE es siempre una libre, cambia cada 10 s y al entregar, y vale 450 frente a 150.
- [ ] Cada fila nueva suma 10 una vez por intento; la rapidez suma `max(0, 100 − 10 × s)`.
- [ ] Llenar las 4 bahías suma 500, sube el nivel y carga el siguiente distrito; tras el 3 vuelve el 1 con velocidad ×1.12.
- [ ] Suenan salto, entrega, urgente, atropello, chapuzón, batería, distrito, fin y tic de los últimos 10 s; `M` silencia y reactiva; en pausa no suena nada.
- [ ] Con el reloj a 0 o al pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios y la letra M); con `ANA` aparece `PUNTUACIÓN GUARDADA_` y existe fila `player_name='ANA'`, `game_id='mensajero-neon'` con ese score.
- [ ] La puntuación aparece en la pestaña MENSAJERO NEÓN de `/salon` sin vaciar caché a mano; orden `score desc`, máximo 10, empate: la más antigua primero.
- [ ] Con `scores` vacía para el juego: "SIN PUNTUACIONES AÚN".
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica; con la BD inaccesible el modal muestra error y permite reintentar.
- [ ] Un `insert` directo con la publishable key de score negativo, >999999 o `game_id` no `playable` (p. ej. `ranaria`) es rechazado; `update`/`delete` rechazados.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, nivel 1, 60 s y 0 entregas, directo a `playing`.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan juego y relojes ("EN PAUSA"); al reanudar no hay salto.
- [ ] Tras PAUSA/REANUDAR con el ratón, Espacio no vuelve a pausar.
- [ ] Canvas 4:3 sin desbordar el CRT a 1440 px y 375 px; en emulación táctil aparece "REQUIERE TECLADO".
- [ ] Salir y volver no duplica bucle, listeners ni sonidos.
- [ ] El canvas no dibuja puntuación, nivel, tiempo, entregas ni GAME OVER.
- [ ] Los demás juegos se comportan igual que antes y no muestran TIEMPO ni ENTREGAS.
- [ ] La biblioteca muestra 13 tarjetas, el chip `ARCADE` pasa de 6 a 7 y el Salón tiene 13 pestañas (sustituye las cifras 12 y 6 de SPEC 09).
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes:** juego nuevo `mensajero-neon`, `ARCADE`, `magenta`. **No:** convertir o sustituir RANARIA.
- **Yes:** personaje, distritos y disposición propios. **No:** recrear juegos existentes.
- **Yes:** reloj global sin vidas y bahía URGENTE. **No:** vidas.
- **Yes:** bonus de tiempo decreciente hasta 0 para garantizar el final. **No:** turnos infinitos.
- **Yes:** arte y sonido por código. **No:** spritesheets ni mp3.
- **Yes:** `time` y `deliveries` como campos opcionales del HUD. **No:** dibujarlos en el canvas ni reutilizar `lines`.
- **Yes:** `best` y `plays` estáticos (`0` y `'0'`).

## Risks

| Riesgo                                                  | Mitigación                                              |
| ------------------------------------------------------- | ------------------------------------------------------- |
| Strict Mode monta dos veces y deja dos bucles/listeners | `destroy()` completo; criterio de salir y volver        |
| Re-render de React en cada frame                        | `onStats` solo al cambiar (`time` en segundos enteros)  |
| Espacio activa el botón con foco                        | `preventDefault` y quitar foco                          |
| Autoplay bloqueado por el navegador                     | `AudioContext` creado o reanudado tras la primera tecla |
| `M` se activa al escribir el nombre                     | Atajos solo en `ready`/`playing`/`paused`               |
| Partida interminable                                    | Sin tiempo extra ni batería desde el nivel 9            |
| Farmear filas a base de golpes                          | Cada golpe cuesta 5 s, más que repetir el recorrido     |
| Temporizadores que corren en pausa                      | Todos avanzan con `dt` del bucle                        |
| Estado de React sobrevive al volver (`cacheComponents`) | `ready` resetea `saved` y `saveError`                   |
| Puntuaciones falsas (sin anti-trampas)                  | CHECKs de rango/formato; asumido, spec futura           |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Anti-trampas, rate limit, moderación de nombres.
- Música y ajustes de volumen.
- Controles táctiles, gamepad, 2 jugadores.
- Vidas, otros power-ups, más distritos, editor de niveles.
- `best` y `plays` calculados; leaderboard en detalle y home.
- Tocar RANARIA u otros juegos simulados.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
