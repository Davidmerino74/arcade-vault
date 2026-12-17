# SPEC 14 — Juego BILLAR RÁPIDO (variante B: contrarreloj con mesas sucesivas)

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 09, SPEC 11, SPEC 12
> **Date:** 2026-12-17
> **Objective:** Añadir al catálogo el juego BILLAR RÁPIDO (id `billar-bolsillo`), jugable en `/juegos/billar-bolsillo/jugar`, un duelo de 7 bolas y 6 troneras contra la CPU con colisiones elásticas y un reloj global que manda la partida, creado desde cero con el arte dibujado por código, con HUD, controles táctiles, modal y leaderboard real en el Salón.

## Por qué existe este spec

Tema de la jam: "BILLAR RÁPIDO — 7 bolas y 6 troneras contra CPU con colisiones elásticas". Es el segundo juego `VERSUS` del catálogo (el primero, DUELO PIXEL, es una arena simulada) y el primero con física de colisiones real. Esta variante es una **contrarreloj**: no hay vidas, solo un reloj global de 90 s que corre también durante los turnos de la CPU. Embolsar bolas da tiempo, las que embolsa la CPU y las faltas lo quitan, y se encadenan mesas de 7 bolas hasta agotar el reloj. Añade el stat `time` al HUD como campo opcional (patrón `length` de SPEC 09).

Modo: **solo añadir** (`games.playable`, `GAME_REGISTRY`, `score-board`, `realBoards` y el gamepad táctil ya existen).

## Scope

**In:**

- Fila nueva `billar-bolsillo` en `games` por migración (`position = 13`, `playable = true`), portada `cover-billar-bolsillo` en `app/globals.css` (no existe ninguna portada de billar).
- Motor `lib/games/billar-bolsillo.ts` sin React: canvas, física, bucle de paso fijo, teclado, `press`/`release`, callbacks.
- Mesa en canvas lógico 640×480 (4:3): marco de 40 px y zona de juego de 560×400 entre (40,40) y (600,440), tapete verde azulado oscuro con borde cian neón.
- 6 troneras de radio 22 px: esquinas (40,40), (600,40), (40,440), (600,440) y laterales (320,40) y (320,440).
- 8 bolas de radio 12 px y masa igual: la blanca y 7 numeradas. Posiciones iniciales: blanca en (160,240); bola 7 en (440,240); bolas 1–6 a 25 px del centro en los ángulos 0°, 60°, …, 300° (la bola k en `(440 + 25·cos(60°·(k−1)), 240 + 25·sin(60°·(k−1)))`).
- Física: pasos fijos de 1/240 s (`dt` del frame limitado a 50 ms); choque bola-bola elástico (restitución 1, se intercambian las componentes normales); bandas con restitución 0,8 (el centro de la bola queda confinado a [52,588]×[52,428]); fricción como deceleración constante de 200 px/s²; una bola con velocidad < 10 px/s se detiene; sin efecto ni giro. Si el movimiento supera 8 s, todas las bolas se detienen.
- Embolsado: el centro de una bola llega a ≤ 22 px del centro de una tronera; la bola desaparece (la blanca vuelve al punto de saque).
- Turno del jugador:
  - `←`/`→` giran la mira a 100°/s (izquierda = antihorario); `↑`/`↓` afinan a 25°/s (arriba = antihorario).
  - Al empezar tu turno la mira apunta a la bola más cercana a la blanca.
  - Guía punteada desde la blanca hasta el primer contacto (máx. 320 px).
  - Mantener Espacio carga la potencia: barra que sube de 0 a 100 % en 0,8 s y baja en 0,8 s (ida y vuelta). Soltar dispara con velocidad `150 + 750 × potencia` px/s (150–900 px/s). La pulsación de Espacio que arranca la partida no carga potencia.
  - Reloj de tiro de 8 s por turno (barra fina en el raíl inferior): si llega a 0 se dispara solo, con la mira actual y potencia 0,3.
  - Pausar con Espacio mantenido cancela la carga sin disparar.
- Turno de la CPU (entradas ignoradas): tarda `max(0.4; 1.0 − 0.1·(nivel − 1))` s en apuntar (giro visible de la mira) y dispara. Algoritmo: para cada par (bola, tronera) calcula el punto fantasma `G = bola − 24·unitario(tronera − bola)`; descarta el par si la trayectoria blanca→G pasa a < 23 px del centro de otra bola o si el ángulo de corte supera 75°; elige el de menor `dist(blanca,G) + dist(bola,tronera)`; potencia `clamp(0.3 + suma/1200; 0.3; 1)`; sin par válido, apunta a la bola más cercana con potencia 0.5. Error angular uniforme de ±`max(0.8; 6 − 0.7·(nivel − 1))` grados (6° en nivel 1, 0,8° desde el nivel 9).
- Reloj global:
  - Empieza en 90 s, máximo 120 s. Corre siempre que el estado es `playing` (turnos de la CPU y bolas en movimiento incluidos) y se detiene en pausa y en `ready`.
  - Llegar a 0 termina la partida al instante (`over`), aunque haya bolas en movimiento.
  - Bola tuya embolsada: `+max(0; 4 − floor((nivel − 1)/2))` s (4 s en niveles 1–2, 3 en 3–4, 2 en 5–6, 1 en 7–8, 0 desde el nivel 9).
  - Bola embolsada por la CPU: −2 s.
  - Falta (blanca embolsada o tiro sin tocar bola): −3 s, −50 puntos (sin bajar de 0) y pasa el turno.
- Mesa y nivel:
  - Una mesa termina cuando se embolsan las 7 bolas (entre ambos). La ganas si has embolsado 4 o más (con 7 bolas no hay empate).
  - Ganada: `+300 + 10 × segundos restantes` puntos, `+max(0; 10 − nivel)` s, nivel +1 y rack nuevo.
  - Perdida: −5 s y rack nuevo en el mismo nivel.
  - Nivel = mesas ganadas + 1. El saque (rotura) alterna en cada mesa; empieza el jugador.
  - Quien embolsa al menos una bola sin falta repite turno; si no, pasa al rival al detenerse todas las bolas.
  - La blanca embolsada reaparece en (160,240); si está ocupado, en el primer hueco libre probando desplazamientos verticales de 26 px alternando arriba y abajo.
- Puntuación: bola embolsada por ti +100; +50 más si la bola tocó una banda antes de entrar (tiro de banda); mesa ganada y falta como arriba. Máximo por mesa: 7 × 150 + 300 + 10 × 120 = 2550.
- Fin garantizado: desde el nivel 9 las bolas ya no dan tiempo y desde el nivel 10 la mesa tampoco; el reloj solo baja, así que la partida siempre termina.
- Canvas dibuja solo elementos de juego: mesa, bolas, guía, barra de potencia y reloj de tiro (raíl inferior izquierdo), rótulo "TU TURNO"/"TURNO CPU" (raíl inferior derecho) y las bolas embolsadas de cada bando (raíl superior: 7 huecos, a la izquierda las tuyas y a la derecha las de la CPU).
- Componente cliente `components/games/billar-bolsillo-canvas.tsx`.
- Entrada `billar-bolsillo` en `GAME_REGISTRY` con `hud: { lives: false, lines: false, time: true }`, `initial: { score: 0, level: 1, time: 90 }` y `touch` (ver Data model). `GameStats` gana `time?: number` y `hud` gana `time?: boolean` (opcionales: los demás juegos no cambian). El HUD muestra PUNTOS, NIVEL y TIEMPO.
- Modal "FIN DEL JUEGO", "JUGAR DE NUEVO".
- Pantalla inicial "PULSA ESPACIO" con controles; "TOCA PARA EMPEZAR" en táctil; pausa con botón, `P`/`Esc` y automática.
- Controles de teclado: `←↑→↓` y `Espacio`. Táctil: cruceta de 4 direcciones y botón A "TIRO" (mantener y soltar).
- Canvas 640×480 escalado al CRT con `devicePixelRatio`.
- Guardado real con `submitScore` y top 10 en la pestaña BILLAR RÁPIDO del Salón.

**Out of scope:**

- Auth, `user_id`, anti-trampas, rate limit, moderación de nombres.
- Sonido y música.
- Efecto (spin), bola en mano libre, grupos lisas/rayadas, reglas de 8 bolas.
- Vidas, dos jugadores, apuntado con ratón o puntero.
- Sprites bitmap, partículas, skins (las añade `skin-designer` después).
- `best`/`plays` calculados; leaderboard en detalle y home.
- DUELO PIXEL y los demás juegos con arena simulada.
- Tests automatizados.

## Data model

Migración `supabase/migrations/<timestamp>_billar_bolsillo_game.sql`:

```sql
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('billar-bolsillo', 'BILLAR RÁPIDO', 'Siete bolas, seis troneras y la CPU enfrente.',
   'Apunta con las flechas, mantén Espacio para cargar la potencia y suéltalo para tirar. Siete bolas, seis troneras y una CPU que no perdona: embolsa más que ella.',
   'VERSUS', 'cover-billar-bolsillo', 'cyan', 0, '0', 13, true);
```

Política de scores: no se crea ninguna nueva. `scores_insert_playable` acepta el juego al tener `playable = true`.

```ts
// lib/games/registry.ts (cambios)
export type GameStats = {
  score: number;
  level: number;
  lives?: number;
  lines?: number;
  length?: number;
  time?: number; // segundos enteros restantes (redondeo hacia arriba)
};
// GameEntry.hud: { lives: boolean; lines: boolean; length?: boolean; time?: boolean }
// Si SPEC 10 (mensajero-neon) ya añadió `time`, se reutiliza tal cual.

"billar-bolsillo": {
  touch: [
    LEFT,
    { code: "ArrowUp", ariaLabel: "Afinar a la izquierda", zone: "pad" },
    { code: "ArrowDown", ariaLabel: "Afinar a la derecha", zone: "pad" },
    RIGHT,
    { code: "Space", label: "TIRO", ariaLabel: "Cargar potencia y disparar", zone: "action", slot: "a" },
  ],
  Canvas: BillarCanvas,
  hud: { lives: false, lines: false, time: true },
  initial: { score: 0, level: 1, time: 90 },
},
```

```ts
// lib/games/billar-bolsillo.ts
export type BillarStatus = "ready" | "playing" | "paused" | "over";

export type BillarStats = {
  score: number;
  level: number; // mesa actual
  time: number; // segundos enteros restantes del reloj global
};

export type BillarCallbacks = {
  onStats: (stats: BillarStats) => void; // solo cuando cambia algún valor
  onStatus: (status: BillarStatus) => void; // en cada transición
};

export type BillarGame = GameHandle; // pause, resume, end, restart, destroy, press, release

export function createBillar(
  canvas: HTMLCanvasElement,
  callbacks: BillarCallbacks,
): BillarGame;
```

Convenciones:

- Todo el estado (bolas, velocidades, turno, mira, potencia, relojes, CPU, acumulador, teclas, `lastTime`) vive dentro de la instancia; sin globals de módulo mutables.
- Bucle `requestAnimationFrame` con acumulador de pasos fijos de 1/240 s; todos los relojes (global, de tiro, de la CPU) avanzan con `dt`, no con `setTimeout`; se reinicia `lastTime` al reanudar y se limpian las teclas al pausar. Teclado y `press`/`release` comparten `handlePress`/`handleRelease`.
- `onStats` notifica `time` solo al cambiar el segundo entero (redondeo hacia arriba).
- El canvas no dibuja puntuación, nivel, tiempo global ni GAME OVER; sí mesa, bolas, guía, potencia, reloj de tiro, rótulo de turno, bolas embolsadas y "PULSA ESPACIO"/"TOCA PARA EMPEZAR".
- Estados internos (resolución del tiro, cambio de mesa) no salen al exterior.
- Score máximo: sin tiempo extra desde el nivel 10 la partida es finita; con unas 20 mesas como cota holgada el total queda por debajo de 51 000 (20 × 2550). Se acota con `Math.min(999999, score)`.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams`. La UI nueva (portada, estilos del canvas, stat TIEMPO del HUD, "TOCA PARA EMPEZAR") usa el skill `frontend-design`.

1. **Migración.** Fila `billar-bolsillo` (`playable = true`, `position = 13`). `npm run db:push`, `npm run db:types`. Verificar: `select count(*) from games` = 14 y `select id from games where playable` = `asteroides`, `tetris`, `arkanoid`, `snake`, `ajolote`, `billar-bolsillo`.
2. **Portada.** Estilo `cover-billar-bolsillo` en `app/globals.css`. Verificar: aparece en la biblioteca y `/juegos/billar-bolsillo` carga (arena simulada mientras no esté en el registro); `cover-duelo` intacto.
3. **Motor: física.** `lib/games/billar-bolsillo.ts`: bolas, pasos fijos, choques elásticos, bandas, fricción, troneras. Verificar: `npm run build`; un impacto frontal transfiere toda la velocidad.
4. **Motor: reglas y CPU.** Turnos, faltas, mesa de 7 bolas, tiros de banda, puntuación y algoritmo de la CPU con error angular. Verificar: la CPU embolsa bolas en nivel 1 y falla más que en nivel 9.
5. **Motor: relojes.** Reloj global (ganancias, penalizaciones, tope 120 s, fin a 0), reloj de tiro de 8 s con disparo automático y finitud desde el nivel 10. Verificar: la partida termina a 0 s y el reloj no pasa de 120 s.
6. **Componente.** `components/games/billar-bolsillo-canvas.tsx` (client): motor en `useEffect`, `useEffectEvent` para callbacks, `destroy()` al desmontar, `gameRef`, devuelve solo el `<canvas>`.
7. **Registro y HUD.** Entrada en `lib/games/registry.ts`; `GameStats.time?` y `hud.time?`; `components/game-player.tsx` muestra TIEMPO cuando `hud.time`. Verificar: el HUD muestra PUNTOS, NIVEL y TIEMPO sin vidas; los demás juegos iguales.
8. **Teclado y pausa.** `←↑→↓` y Espacio; `P`/`Esc` alternan pausa; `preventDefault` en flechas y Espacio solo en `ready`/`playing`; pausa en `visibilitychange` y `blur`; limpiar teclas, cancelar la carga y congelar todos los relojes al pausar.
9. **Escalado y táctil.** Clase 4:3 del canvas con `devicePixelRatio` y redimensionado; `press`/`release` en el motor; "TOCA PARA EMPEZAR" con `TOUCH_QUERY` (`lib/games/touch.ts`) y sin ayuda de teclado. Verificar: partida completa sin teclado y sin scroll en 375×667 y 667×375.
10. **Leaderboard.** Verificar que `submitScore` acepta `billar-bolsillo` y que el Salón muestra su pestaña con `getTopScores("billar-bolsillo", 10)` en `<Suspense>`.
11. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `games` tiene 14 filas; `playable = true` solo en `asteroides`, `tetris`, `arkanoid`, `snake`, `ajolote` y `billar-bolsillo`; la fila nueva es `VERSUS`, `cyan`, `cover-billar-bolsillo`, `position = 13`.
- [ ] `/juegos/billar-bolsillo/jugar` muestra "PULSA ESPACIO" con los controles; nada se mueve y el reloj no corre hasta pulsarlo.
- [ ] La mesa tiene 6 troneras (4 esquinas y 2 laterales), 8 bolas (blanca y 7 numeradas) y la bola 7 está en el centro del hexágono de 6 bolas.
- [ ] `←`/`→` giran la mira (una vuelta completa en 3,6 s ± 0,3 s); `↑`/`↓` afinan más despacio; la guía punteada llega al primer contacto con 320 px como máximo.
- [ ] Mantener Espacio hace subir y bajar la barra de potencia (0 → 100 % en 0,8 s); soltar dispara; la página no hace scroll con flechas ni Espacio durante la partida.
- [ ] Con potencia 100 % la blanca sale a 900 px/s y con 0 % a 150 px/s (± 5 %).
- [ ] En un impacto frontal blanca → bola, la blanca queda parada y la bola sale con la velocidad previa de la blanca (± 2 %); tras un rebote perpendicular en banda la velocidad es el 80 % de la previa (± 2 %).
- [ ] Una bola se embolsa cuando su centro llega a 22 px de una tronera; la blanca embolsada reaparece en (160,240) o en el hueco libre más próximo.
- [ ] La partida empieza con 0 puntos, nivel 1 y TIEMPO 90; el HUD no muestra vidas.
- [ ] El reloj global corre durante el turno de la CPU y con las bolas en movimiento; PAUSA lo detiene; al llegar a 0 se abre el modal al instante.
- [ ] Embolsar una bola tuya suma 4 s en los niveles 1–2, 3 s en 3–4, 2 s en 5–6, 1 s en 7–8 y 0 s desde el nivel 9; una bola de la CPU resta 2 s; el reloj nunca supera 120 s.
- [ ] Una falta resta 3 s y 50 puntos (sin bajar de 0) y pasa el turno.
- [ ] Si no disparas en 8 s, el tiro sale solo con la mira actual y potencia 0,3.
- [ ] Una bola tuya suma 100 puntos y 150 si tocó una banda antes de entrar.
- [ ] Al embolsarse la 7.ª bola la mesa termina: con 4 o más bolas tuyas suma `300 + 10 × segundos restantes`, `max(0, 10 − nivel)` s y sube el nivel; con 3 o menos resta 5 s y repite nivel; en ambos casos aparece un rack nuevo y el saque alterna.
- [ ] A partir del nivel 10 ganar una mesa ya no suma tiempo; una partida sin ganancias termina siempre.
- [ ] El error angular de la CPU es de ±6° en nivel 1 y ±0,8° desde el nivel 9; tarda 1,0 s en apuntar en nivel 1 y 0,4 s desde el nivel 7; durante su turno las teclas no tienen efecto.
- [ ] Al llegar el reloj a 0 o al pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios); con `ANA`, "GUARDAR PUNTUACIÓN" muestra `PUNTUACIÓN GUARDADA_` y existe una fila `player_name='ANA'`, `game_id='billar-bolsillo'` con el score del HUD.
- [ ] Esa puntuación aparece en la pestaña BILLAR RÁPIDO de `/salon` sin vaciar caché a mano; orden `score desc`, máximo 10, empate: la más antigua primero.
- [ ] Con `scores` vacía para el juego: "SIN PUNTUACIONES AÚN".
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica; con la BD inaccesible el modal muestra un error y permite reintentar.
- [ ] Un `insert` directo con la publishable key de score negativo, >999999 o `game_id` de juego no `playable` (p. ej. `duelo-pixel`) es rechazado; `update`/`delete` rechazados.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, nivel 1 y TIEMPO 90, directo a `playing`.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan bolas, mira, CPU y todos los relojes ("EN PAUSA"); al reanudar nada salta y una carga de potencia en curso se cancela sin disparar.
- [ ] Tras PAUSA/REANUDAR con el ratón, Espacio no vuelve a pausar.
- [ ] El canvas mantiene 4:3 sin desbordar el CRT a 1440 px y 375 px.
- [ ] En emulación táctil el gamepad muestra la cruceta de 4 direcciones y el botón A "TIRO" (B apagado); el canvas muestra "TOCA PARA EMPEZAR" y no la ayuda de teclado; mantener A carga la potencia y soltarlo dispara.
- [ ] Una partida completa se juega sin teclado y sin scroll en 375×667 y 667×375.
- [ ] Salir y volver no duplica bucle ni listeners (el reloj no baja más deprisa).
- [ ] El canvas no dibuja puntuación, nivel, tiempo global ni GAME OVER.
- [ ] No se reproduce ningún sonido.
- [ ] Asteroides, Tetris, Arkanoid, Snake, Ajolote, DUELO PIXEL y los demás juegos se comportan igual que antes y su HUD no muestra TIEMPO; el "GUARDAR PUNTUACIÓN" de los simulados sigue siendo mock.
- [ ] La biblioteca muestra 14 tarjetas, el chip `VERSUS` pasa de 1 a 2 y el Salón tiene 14 pestañas (sustituye las cifras 13 y 1 de SPEC 09 por las del catálogo actual).
- [ ] `/juegos/billar-bolsillo` muestra título, descripción y leaderboard mock; la tarjeta usa `cover-billar-bolsillo`.
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes:** juego nuevo `billar-bolsillo`, `VERSUS` y `cyan` (categoría con un solo juego). **No:** sustituir o convertir DUELO PIXEL.
- **Yes:** portada `cover-billar-bolsillo`. **No:** reutilizar portadas existentes.
- **Yes:** reloj global sin vidas, que corre también en el turno de la CPU. **No:** vidas ni reloj solo en tu turno.
- **Yes:** ganancia de tiempo decreciente hasta 0 para garantizar el final. **No:** partidas infinitas.
- **Yes:** mesa de 7 bolas que se juega hasta vaciarse; gana quien embolsa 4. **No:** grupos ni reglas de 8 bolas.
- **Yes:** bonus por tiro de banda. **No:** efecto (spin).
- **Yes:** `time` como campo opcional en `GameStats` y `hud`. **No:** dibujarlo en el canvas ni reutilizar `lines`.
- **Yes:** arte por código. **No:** sprites ni sonido.
- **Yes:** `best` y `plays` estáticos (`0` y `'0'`).

## Risks

| Riesgo                                                       | Mitigación                                                               |
| ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| Strict Mode monta dos veces y deja dos bucles/listeners      | `destroy()` completo; criterio de salir y volver                         |
| Re-render de React en cada frame                             | `onStats` solo cuando cambia un valor (`time` en segundos enteros)       |
| Espacio activa el botón con foco                             | `preventDefault` y quitar foco; criterio específico                      |
| Bolas rápidas atraviesan a otras (túnel)                     | Pasos de 1/240 s: 900 px/s = 3,75 px por paso, menos que el radio        |
| Bolas solapadas o atascadas tras un choque múltiple          | Separar el solape en cada choque y limitar a 8 s el movimiento           |
| Partida interminable                                         | Sin tiempo extra por bola desde el nivel 9 ni por mesa desde el nivel 10 |
| Temporizadores que corren en pausa                           | Todos avanzan con `dt` del bucle; se congelan al pausar                  |
| Granjear tiempo dejando que la CPU pierda bolas              | La CPU resta 2 s por bola y la mesa perdida resta 5 s                    |
| Disparo automático por reloj de tiro durante la carga        | El disparo usa la potencia 0,3 fija y reinicia la carga                  |
| Estado de React sobrevive al volver (`cacheComponents`)      | `ready` resetea `saved` y `saveError`, como en SPEC 06                   |
| Colisión con `time` si SPEC 10 se implementa antes           | Reutilizar el campo existente; no duplicarlo                             |
| Si SPEC 10 se implementa antes, `position` y conteos cambian | Recalcular `position = max + 1` y las cifras de tarjetas y pestañas      |
| Puntuaciones falsas (sin anti-trampas)                       | CHECKs de rango/formato; asumido, spec futura                            |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Anti-trampas, rate limit, moderación de nombres.
- Sonido y efectos.
- Efecto (spin), bola en mano, grupos, 8 bolas, vidas, dos jugadores.
- Apuntado con ratón o puntero.
- Skins (las aplica `skin-designer` después).
- `best` y `plays` calculados; leaderboard en detalle y home.
- Sustituir o tocar DUELO PIXEL y otros juegos simulados.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
