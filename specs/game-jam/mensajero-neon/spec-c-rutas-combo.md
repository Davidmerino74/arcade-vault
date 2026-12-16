# SPEC 10 — Juego MENSAJERO NEÓN (variante C: rutas con destino y combo)

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 09
> **Date:** 2026-12-16
> **Objective:** Añadir al catálogo el juego MENSAJERO NEÓN (id `mensajero-neon`), jugable en `/juegos/mensajero-neon/jugar`, creado desde cero con arte y sonido generados por código, con HUD, modal y leaderboard real en el Salón.

## Por qué existe este spec

Tema de la jam: "CRUCE TRÁFICO — cruzas carriles de tráfico y ríos con troncos hasta bahías de meta; puntos por fila, bahía y tiempo". KIP, un robot mensajero monorrueda, cruza una ciudad portuaria de neón para dejar paquetes en bahías de carga. Esta variante es la **táctica**: cada paquete tiene una bahía de destino, acertar encadena un combo y KIP puede hacer un salto turbo de 2 filas. Son 5 rutas con final. Convive con RANARIA (arena simulada), que no cambia.

Modo: **solo añadir** (`games.playable`, `GAME_REGISTRY`, `score-board` y `realBoards` ya existen).

## Scope

**In:**

- Fila nueva `mensajero-neon` en `games` por migración (`position = 12`, `playable = true`), portada `cover-mensajero-neon` en `app/globals.css`.
- Motor `lib/games/mensajero-neon.ts` sin React: canvas, bucle, teclado, callbacks.
- Rejilla 16×12 celdas de 40 px (canvas lógico 640×480, 4:3). Fila 0: bahías. Filas 1–10: avenidas, canales y aceras. Fila 11: salida. KIP sale de la columna 8, fila 11.
- Movimiento por saltos de 1 celda (110 ms), con 1 salto en cola.
- **Turbo:** `Espacio` durante la partida salta 2 filas hacia arriba (160 ms), sin colisión con la fila intermedia; recarga de 3 s, indicada con un anillo bajo KIP.
- 4 bahías de 2 celdas, cada una con color y símbolo propios (▲ cian, ● amarillo, ■ verde, ◆ magenta). No se quedan ocupadas. Saltar a un muro se bloquea sin penalizar.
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
- **5 rutas** con 3, 4, 5, 6 y 7 paquetes (25 en total). Distritos 1, 2, 3, 1, 2 con velocidad ×1.00, ×1.08, ×1.16, ×1.24, ×1.32.
- Destino: cada paquete lleva el símbolo de una bahía al azar, distinta de la del paquete anterior.
- 3 vidas. Reloj de **40 s por paquete**; se reinicia al reaparecer y tras entregar.
- Muerte: vehículo, agua sin apoyo, arrastre fuera del canvas o reloj a 0. Resta 1 vida y pone el combo en ×1; el paquete y su destino se mantienen.
- **Combo:** empieza en ×1, sube 1 por cada entrega correcta (máx. ×5).
- Puntuación:
  - +10 por cada fila nueva alcanzada en el intento (máx. 110).
  - Entrega correcta: `(100 + 5 × segundos restantes) × combo`, y después el combo sube.
  - Entrega en bahía equivocada: +50 fijos, combo a ×1; el paquete cuenta como gastado.
  - Fin de ruta: +500 × número de ruta.
  - Victoria: +1000 por vida restante.
- Game over al perder la tercera vida; victoria (también `over`) al completar la ruta 5.
- Sonido propio sintetizado con Web Audio, volumen 0.15: salto (420→520 Hz, 60 ms), turbo (300→900 Hz, 140 ms), entrega (3 notas desde 523 Hz, 1 semitono más por nivel de combo), error de bahía (180 Hz, 200 ms), atropello (ruido, 200 ms), chapuzón (300→80 Hz, 250 ms), ruta completa (4 notas), fin (3 descendentes). `M` silencia o reactiva.
- Arte por código: fondo azul noche, KIP magenta con antena y paquete con su símbolo, vehículos con faros, agua animada, troncos, palés y bahía de destino parpadeando.
- Componente cliente `components/games/mensajero-neon-canvas.tsx`.
- Entrada `mensajero-neon` en `GAME_REGISTRY` (`hud: { lives: true, lines: false, time: true, combo: true }`, `initial: { score: 0, lives: 3, level: 1, time: 40, combo: 1 }`); `GameStats` gana `time?` y `combo?: number`, `hud` gana `time?` y `combo?: boolean` (opcionales). El HUD muestra PUNTOS, VIDAS, NIVEL (ruta), TIEMPO y COMBO (`×N`).
- Modal "FIN DEL JUEGO", "JUGAR DE NUEVO".
- Pantalla inicial "PULSA ESPACIO" con controles; pausa con botón, `P`/`Esc` y automática.
- Controles: `←↑→↓` y `W A S D`; `Espacio` turbo; `M` sonido.
- Canvas escalado al CRT con `devicePixelRatio`; aviso "REQUIERE TECLADO" en táctil.
- Guardado real con `submitScore` y top 10 en la pestaña MENSAJERO NEÓN del Salón.

**Out of scope:**

- Auth, `user_id`, anti-trampas, rate limit, moderación de nombres.
- Música de fondo, ficheros de audio, control de volumen en la UI.
- Controles táctiles y gamepad.
- Otros power-ups, rutas infinitas, 2 jugadores, editor de niveles.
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
  level: number; // ruta 1–5
  time: number; // segundos enteros restantes del paquete
  combo: number; // 1–5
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

`lib/games/mensajero-neon-levels.ts` exporta los 3 distritos (`rows`, `lanes`, `bays`) y las 5 rutas (distrito, paquetes, factor de velocidad).

Convenciones:

- Todo el estado (posición, carriles, reloj, turbo, combo, destino, audio) vive en la instancia; sin globals mutables.
- Bucle `requestAnimationFrame` con `dt` máximo 50 ms; reloj y recarga del turbo avanzan con `dt`.
- El canvas no dibuja puntuación, vidas, ruta, tiempo, combo ni GAME OVER; sí escenario, KIP, destino, anillo de turbo y "PULSA ESPACIO".
- La victoria pasa a `over`; no sale un estado "win".
- Score: partida finita (25 paquetes, 3 vidas). Máximo aproximado < 55.000 (25 × 1610 + 7500 + 3000 = 50.750), dentro del CHECK 0–999999.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams`. La UI nueva (portada, aviso táctil, estilos del canvas, stats TIEMPO y COMBO) usa el skill `frontend-design`.

1. **Migración.** Fila `mensajero-neon`. `npm run db:push`, `npm run db:types`. Verificar: `select count(*) from games` = 13 y 5 juegos `playable`.
2. **Catálogo y portada.** Estilo `cover-mensajero-neon`. Verificar: aparece en la biblioteca y `cover-rana` sigue igual.
3. **Niveles.** `lib/games/mensajero-neon-levels.ts`. Verificar: 3 distritos válidos y 25 paquetes en 5 rutas.
4. **Motor base.** Carriles, saltos, colisiones, arrastre, vidas y reloj. Verificar: `npm run build`.
5. **Rutas, destino, combo y turbo.** Verificar: partida completa de 5 rutas con victoria.
6. **Sonido.** Sintetizador en el motor; `AudioContext` en la primera pulsación de Espacio; `M` silencia. Verificar: cada evento suena y sin Web Audio el juego funciona.
7. **Componente.** `components/games/mensajero-neon-canvas.tsx`: `useEffect`, `useEffectEvent`, `destroy()`, `gameRef`, aviso táctil.
8. **Registro y HUD.** Entrada en `lib/games/registry.ts`; `time` y `combo` en `GameStats`/`hud`; `components/game-player.tsx` muestra TIEMPO y COMBO.
9. **Teclado y pausa.** `P`/`Esc`; `preventDefault` en flechas y Espacio solo en `ready`/`playing`; Espacio inicia en `ready` y es turbo en `playing` (ignorar autorrepetición); pausa en `visibilitychange` y `blur`.
10. **Escalado y táctil.** Clase 4:3, HiDPI, aviso `@media (hover: none) and (pointer: coarse)`.
11. **Leaderboard.** `submitScore` acepta `mensajero-neon`; pestaña del Salón con `getTopScores("mensajero-neon", 10)` en `<Suspense>`.
12. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `games` tiene 13 filas; `playable = true` solo en `asteroides`, `tetris`, `arkanoid`, `snake` y `mensajero-neon`.
- [ ] `/juegos/mensajero-neon/jugar` muestra "PULSA ESPACIO" con controles; nada se mueve ni suena hasta pulsarlo.
- [ ] `←↑→↓` y `W A S D` saltan 1 celda; la página no hace scroll con flechas ni Espacio durante la partida.
- [ ] La partida empieza en la ruta 1 con 0 puntos, 3 vidas, 40 s y COMBO ×1.
- [ ] `Espacio` salta 2 filas sin colisionar con la intermedia, solo cada 3 s; el anillo muestra la recarga.
- [ ] Cada paquete muestra un símbolo y su bahía parpadea; el destino nunca repite el anterior.
- [ ] Entrega correcta suma `(100 + 5 × s) × combo` y el combo sube hasta ×5; bahía equivocada suma 50 y vuelve a ×1.
- [ ] Morir resta 1 vida, pone el combo en ×1 y conserva el paquete y su destino.
- [ ] Cada fila nueva suma 10 una vez por intento.
- [ ] Las rutas tienen 3, 4, 5, 6 y 7 paquetes; completar la ruta N suma 500 × N y carga la siguiente con su factor de velocidad.
- [ ] Completar la ruta 5 suma 1000 por vida restante y abre el modal.
- [ ] Suenan salto, turbo, entrega (tono según combo), error, atropello, chapuzón, ruta y fin; `M` silencia y reactiva; en pausa no suena nada.
- [ ] Al perder la tercera vida, ganar o pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios y la letra M); con `ANA` aparece `PUNTUACIÓN GUARDADA_` y existe fila `player_name='ANA'`, `game_id='mensajero-neon'` con ese score.
- [ ] La puntuación aparece en la pestaña MENSAJERO NEÓN de `/salon` sin vaciar caché a mano; orden `score desc`, máximo 10, empate: la más antigua primero.
- [ ] Con `scores` vacía para el juego: "SIN PUNTUACIONES AÚN".
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica; con la BD inaccesible el modal muestra error y permite reintentar.
- [ ] Un `insert` directo con la publishable key de score negativo, >999999 o `game_id` no `playable` (p. ej. `ranaria`) es rechazado; `update`/`delete` rechazados.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, 3 vidas, ruta 1, 40 s y ×1, directo a `playing`.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan juego, reloj y recarga ("EN PAUSA"); al reanudar no hay salto.
- [ ] Tras PAUSA/REANUDAR con el ratón, Espacio no vuelve a pausar.
- [ ] Canvas 4:3 sin desbordar el CRT a 1440 px y 375 px; en emulación táctil aparece "REQUIERE TECLADO".
- [ ] Salir y volver no duplica bucle, listeners ni sonidos.
- [ ] El canvas no dibuja puntuación, vidas, ruta, tiempo, combo ni GAME OVER.
- [ ] Los demás juegos se comportan igual que antes y no muestran TIEMPO ni COMBO.
- [ ] La biblioteca muestra 13 tarjetas, el chip `ARCADE` pasa de 6 a 7 y el Salón tiene 13 pestañas (sustituye las cifras 12 y 6 de SPEC 09).
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes:** juego nuevo `mensajero-neon`, `ARCADE`, `magenta`. **No:** convertir o sustituir RANARIA.
- **Yes:** personaje, distritos y disposición propios. **No:** recrear juegos existentes.
- **Yes:** destino por símbolo y color (accesible sin distinguir colores). **No:** solo color.
- **Yes:** 5 rutas con final y combo hasta ×5. **No:** partida infinita.
- **Yes:** turbo en `Espacio` con recarga. **No:** turbo ilimitado.
- **Yes:** arte y sonido por código. **No:** spritesheets ni mp3.
- **Yes:** `time` y `combo` como campos opcionales del HUD. **No:** dibujarlos en el canvas.
- **Yes:** `best` y `plays` estáticos (`0` y `'0'`).

## Risks

| Riesgo                                                  | Mitigación                                              |
| ------------------------------------------------------- | ------------------------------------------------------- |
| Strict Mode monta dos veces y deja dos bucles/listeners | `destroy()` completo; criterio de salir y volver        |
| Re-render de React en cada frame                        | `onStats` solo al cambiar (`time` en segundos enteros)  |
| Espacio activa el botón con foco                        | `preventDefault` y quitar foco                          |
| Espacio de inicio dispara también el turbo              | La pulsación que inicia se consume; ignorar `repeat`    |
| Autoplay bloqueado por el navegador                     | `AudioContext` creado o reanudado tras la primera tecla |
| `M` se activa al escribir el nombre                     | Atajos solo en `ready`/`playing`/`paused`               |
| Turbo trivializa los carriles                           | Recarga de 3 s y aterrizaje con colisión normal         |
| Estado de React sobrevive al volver (`cacheComponents`) | `ready` resetea `saved` y `saveError`                   |
| Puntuaciones falsas (sin anti-trampas)                  | CHECKs de rango/formato; asumido, spec futura           |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Anti-trampas, rate limit, moderación de nombres.
- Música y ajustes de volumen.
- Controles táctiles, gamepad, 2 jugadores.
- Otros power-ups, rutas infinitas, editor de niveles.
- `best` y `plays` calculados; leaderboard en detalle y home.
- Tocar RANARIA u otros juegos simulados.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
