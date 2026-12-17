# SPEC 14 — Juego BILLAR RÁPIDO (variante A: duelo por frames con vidas)

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 11, SPEC 12
> **Date:** 2026-12-17
> **Objective:** Añadir al catálogo el juego BILLAR RÁPIDO (id `billar-bolsillo`), jugable en `/juegos/billar-bolsillo/jugar`, un duelo de 7 bolas y 6 troneras contra la CPU con colisiones elásticas, creado desde cero con el arte dibujado por código, con HUD, controles táctiles, modal y leaderboard real en el Salón.

## Por qué existe este spec

Tema de la jam: "BILLAR RÁPIDO — 7 bolas y 6 troneras contra CPU con colisiones elásticas". Es el segundo juego `VERSUS` del catálogo (el primero, DUELO PIXEL, es una arena simulada) y el primero con física de colisiones real. Esta variante es un **duelo por frames con vidas**: cada frame se gana embolsando 4 de las 7 bolas antes que la CPU; ganar sube de nivel y mejora la puntería de la CPU, perder un frame cuesta una de las 3 vidas, y a los 12 frames ganados hay victoria final. No añade campos nuevos al HUD (usa `lives`).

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
  - Pausar con Espacio mantenido cancela la carga sin disparar.
- Turno de la CPU (entradas ignoradas): tarda `max(0.5; 1.2 − 0.1·(nivel − 1))` s en apuntar (giro visible de la mira) y dispara. Algoritmo: para cada par (bola, tronera) calcula el punto fantasma `G = bola − 24·unitario(tronera − bola)`; descarta el par si la trayectoria blanca→G pasa a < 23 px del centro de otra bola o si el ángulo de corte supera 75°; elige el de menor `dist(blanca,G) + dist(bola,tronera)`; potencia `clamp(0.3 + suma/1200; 0.3; 1)`; sin par válido, apunta a la bola más cercana con potencia 0.5. Error angular uniforme de ±`max(0.8; 5 − 0.6·(nivel − 1))` grados (5° en nivel 1, 0,8° desde el nivel 8).
- Reglas del frame:
  - Se gana embolsando 4 de las 7 bolas (cualquier número, sin grupos): no hay empate posible.
  - Quien embolsa al menos una bola sin falta repite turno; si no, pasa al rival al detenerse todas las bolas.
  - Falta: la blanca se embolsa o no toca ninguna bola. Pierde el turno (si es tuya: −50 puntos, sin bajar de 0). Las bolas embolsadas en ese tiro cuentan igualmente.
  - La blanca embolsada reaparece en (160,240); si está ocupado, en el primer hueco libre probando desplazamientos verticales de 26 px alternando arriba y abajo.
  - Saca (rompe) el jugador en el frame 1; el saque alterna en cada frame nuevo.
- Puntuación: bola embolsada por ti = `100 + 50·(k − 1)` con k = nº de bola seguida en el mismo turno (100, 150, 200, 250); frame ganado: `+500 + 100 × (4 − bolas de la CPU)`; falta −50. Máximo por frame: 700 + 900 = 1600.
- Vidas y nivel: 3 vidas. Perder un frame (la CPU llega a 4) resta 1 vida y repite el mismo nivel con rack nuevo; ganarlo sube el nivel. Nivel = frame actual (1–12). Ganar el frame 12 termina la partida (victoria); 0 vidas la termina (derrota). Ambos van a `over`.
- Canvas dibuja solo elementos de juego: mesa, bolas, guía, barra de potencia (raíl inferior izquierdo), rótulo "TU TURNO"/"TURNO CPU" (raíl inferior derecho) y las bolas embolsadas de cada bando (raíl superior: 4 huecos a la izquierda para ti y 4 a la derecha para la CPU).
- Componente cliente `components/games/billar-bolsillo-canvas.tsx`.
- Entrada `billar-bolsillo` en `GAME_REGISTRY` con `hud: { lives: true, lines: false }`, `initial: { score: 0, lives: 3, level: 1 }` y `touch` (ver Data model). No cambia `GameStats` ni `hud`.
- HUD React (PUNTOS, VIDAS, NIVEL), modal "FIN DEL JUEGO", "JUGAR DE NUEVO".
- Pantalla inicial "PULSA ESPACIO" con controles; "TOCA PARA EMPEZAR" en táctil; pausa con botón, `P`/`Esc` y automática.
- Controles de teclado: `←↑→↓` y `Espacio`. Táctil: cruceta de 4 direcciones y botón A "TIRO" (mantener y soltar).
- Canvas 640×480 escalado al CRT con `devicePixelRatio`.
- Guardado real con `submitScore` y top 10 en la pestaña BILLAR RÁPIDO del Salón.

**Out of scope:**

- Auth, `user_id`, anti-trampas, rate limit, moderación de nombres.
- Sonido y música.
- Efecto (spin), bola en mano libre, grupos lisas/rayadas, reglas de 8 bolas, tronera cantada.
- Dos jugadores, apuntado con ratón o puntero, tiros de práctica.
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
// lib/games/billar-bolsillo.ts
export type BillarStatus = "ready" | "playing" | "paused" | "over";

export type BillarStats = {
  score: number;
  lives: number;
  level: number; // frame actual, 1–12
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

```ts
// lib/games/registry.ts (entrada nueva)
"billar-bolsillo": {
  touch: [
    LEFT,
    { code: "ArrowUp", ariaLabel: "Afinar a la izquierda", zone: "pad" },
    { code: "ArrowDown", ariaLabel: "Afinar a la derecha", zone: "pad" },
    RIGHT,
    { code: "Space", label: "TIRO", ariaLabel: "Cargar potencia y disparar", zone: "action", slot: "a" },
  ],
  Canvas: BillarCanvas,
  hud: { lives: true, lines: false },
  initial: { score: 0, lives: 3, level: 1 },
},
```

Convenciones:

- Todo el estado (bolas, velocidades, turno, mira, potencia, CPU, acumulador de tiempo, teclas, `lastTime`) vive dentro de la instancia; sin globals de módulo mutables.
- Bucle `requestAnimationFrame` con acumulador de pasos fijos de 1/240 s; se reinicia `lastTime` al reanudar y se limpian las teclas al pausar. Teclado y `press`/`release` comparten `handlePress`/`handleRelease`.
- El canvas no dibuja puntuación, vidas, nivel, GAME OVER ni victoria; sí mesa, bolas, guía, potencia, rótulo de turno, bolas embolsadas y "PULSA ESPACIO"/"TOCA PARA EMPEZAR".
- Victoria y derrota pasan a `over`; el estado "win" no sale al exterior.
- Score máximo teórico: 12 frames × 1600 = 19 200 (las faltas solo restan), muy por debajo de 999 999; se acota igualmente con `Math.min(999999, score)`.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams`. La UI nueva (portada, estilos del canvas, "TOCA PARA EMPEZAR") usa el skill `frontend-design`.

1. **Migración.** Fila `billar-bolsillo` (`playable = true`, `position = 13`). `npm run db:push`, `npm run db:types`. Verificar: `select count(*) from games` = 14 y `select id from games where playable` = `asteroides`, `tetris`, `arkanoid`, `snake`, `ajolote`, `billar-bolsillo`.
2. **Portada.** Estilo `cover-billar-bolsillo` en `app/globals.css` (mesa con troneras y bolas, cian y magenta). Verificar: aparece en la biblioteca y `/juegos/billar-bolsillo` carga (arena simulada mientras no esté en el registro); `cover-duelo` intacto.
3. **Motor: física.** `lib/games/billar-bolsillo.ts`: bolas, pasos fijos, choques elásticos, bandas, fricción, troneras. Verificar: `npm run build`; un impacto frontal transfiere toda la velocidad.
4. **Motor: reglas y CPU.** Turnos, faltas, frame a 4 bolas, vidas, niveles, puntuación y algoritmo de la CPU con error angular. Verificar: la CPU embolsa bolas en nivel 1 y falla más que en nivel 8.
5. **Componente.** `components/games/billar-bolsillo-canvas.tsx` (client): motor en `useEffect`, `useEffectEvent` para callbacks, `destroy()` al desmontar, `gameRef`, devuelve solo el `<canvas>`.
6. **Registro y HUD.** Entrada en `lib/games/registry.ts` con `touch`, `hud` e `initial`. Verificar: partida completa jugable; el HUD muestra PUNTOS, VIDAS y NIVEL; los demás juegos iguales.
7. **Teclado y pausa.** `←↑→↓` y Espacio; `P`/`Esc` alternan pausa; `preventDefault` en flechas y Espacio solo en `ready`/`playing`; pausa en `visibilitychange` y `blur`; limpiar teclas y cancelar la carga al pausar.
8. **Escalado y táctil.** Clase 4:3 del canvas con `devicePixelRatio` y redimensionado; `press`/`release` en el motor; "TOCA PARA EMPEZAR" con `TOUCH_QUERY` (`lib/games/touch.ts`) y sin ayuda de teclado. Verificar: partida completa sin teclado y sin scroll en 375×667 y 667×375.
9. **Leaderboard.** Verificar que `submitScore` acepta `billar-bolsillo` y que el Salón muestra su pestaña con `getTopScores("billar-bolsillo", 10)` en `<Suspense>`.
10. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `games` tiene 14 filas; `playable = true` solo en `asteroides`, `tetris`, `arkanoid`, `snake`, `ajolote` y `billar-bolsillo`; la fila nueva es `VERSUS`, `cyan`, `cover-billar-bolsillo`, `position = 13`.
- [ ] `/juegos/billar-bolsillo/jugar` muestra "PULSA ESPACIO" con los controles; nada se mueve hasta pulsarlo.
- [ ] La mesa tiene 6 troneras (4 esquinas y 2 laterales), 8 bolas (blanca y 7 numeradas) y la bola 7 está en el centro del hexágono de 6 bolas.
- [ ] `←`/`→` giran la mira (una vuelta completa en 3,6 s ± 0,3 s); `↑`/`↓` afinan más despacio; la guía punteada llega al primer contacto con 320 px como máximo.
- [ ] Mantener Espacio hace subir y bajar la barra de potencia (0 → 100 % en 0,8 s); soltar dispara; la página no hace scroll con flechas ni Espacio durante la partida.
- [ ] Con potencia 100 % la blanca sale a 900 px/s y con 0 % a 150 px/s (± 5 %).
- [ ] En un impacto frontal blanca → bola, la blanca queda parada y la bola sale con la velocidad previa de la blanca (± 2 %); tras un rebote perpendicular en banda la velocidad es el 80 % de la previa (± 2 %).
- [ ] Una bola se embolsa cuando su centro llega a 22 px de una tronera y desaparece de la mesa; la blanca embolsada reaparece en (160,240) o en el hueco libre más próximo.
- [ ] Embolsar una bola sin falta mantiene el turno; no embolsar ninguna pasa el turno cuando todas las bolas se detienen.
- [ ] Una falta (blanca embolsada o tiro sin tocar bola) pasa el turno y resta 50 puntos al jugador sin bajar de 0.
- [ ] Las bolas embolsadas seguidas en un turno suman 100, 150, 200 y 250 puntos.
- [ ] El frame lo gana quien embolsa 4 bolas; ganarlo suma `500 + 100 × (4 − bolas de la CPU)` y sube el nivel en 1; el saque alterna en cada frame.
- [ ] Perder un frame resta 1 vida y repite el mismo nivel con rack nuevo; con 0 vidas se abre el modal.
- [ ] La CPU tarda 1,2 s en apuntar en nivel 1 y 0,5 s desde el nivel 8; durante su turno las teclas no tienen efecto.
- [ ] El error angular de la CPU es de ±5° en nivel 1 y ±0,8° desde el nivel 8.
- [ ] Ganar el frame 12 abre el modal (victoria) con la puntuación del HUD.
- [ ] Al terminar o al pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios); con `ANA`, "GUARDAR PUNTUACIÓN" muestra `PUNTUACIÓN GUARDADA_` y existe una fila `player_name='ANA'`, `game_id='billar-bolsillo'` con el score del HUD.
- [ ] Esa puntuación aparece en la pestaña BILLAR RÁPIDO de `/salon` sin vaciar caché a mano; orden `score desc`, máximo 10, empate: la más antigua primero.
- [ ] Con `scores` vacía para el juego: "SIN PUNTUACIONES AÚN".
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica; con la BD inaccesible el modal muestra un error y permite reintentar.
- [ ] Un `insert` directo con la publishable key de score negativo, >999999 o `game_id` de juego no `playable` (p. ej. `duelo-pixel`) es rechazado; `update`/`delete` rechazados.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, 3 vidas y nivel 1, directo a `playing`.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan bolas, mira y CPU ("EN PAUSA"); al reanudar nada salta y una carga de potencia en curso se cancela sin disparar.
- [ ] Tras PAUSA/REANUDAR con el ratón, Espacio no vuelve a pausar.
- [ ] El canvas mantiene 4:3 sin desbordar el CRT a 1440 px y 375 px.
- [ ] En emulación táctil el gamepad muestra la cruceta de 4 direcciones y el botón A "TIRO" (B apagado); el canvas muestra "TOCA PARA EMPEZAR" y no la ayuda de teclado; mantener A carga la potencia y soltarlo dispara.
- [ ] Una partida completa se juega sin teclado y sin scroll en 375×667 y 667×375.
- [ ] Salir y volver no duplica bucle ni listeners (la velocidad de las bolas no cambia).
- [ ] El canvas no dibuja puntuación, vidas, nivel, GAME OVER ni victoria.
- [ ] No se reproduce ningún sonido.
- [ ] Asteroides, Tetris, Arkanoid, Snake, Ajolote, DUELO PIXEL y los demás juegos se comportan igual que antes; el "GUARDAR PUNTUACIÓN" de los simulados sigue siendo mock.
- [ ] La biblioteca muestra 14 tarjetas, el chip `VERSUS` pasa de 1 a 2 y el Salón tiene 14 pestañas (sustituye las cifras 13 y 1 de SPEC 09 por las del catálogo actual).
- [ ] `/juegos/billar-bolsillo` muestra título, descripción y leaderboard mock; la tarjeta usa `cover-billar-bolsillo`.
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes:** juego nuevo `billar-bolsillo`, `VERSUS` y `cyan` (categoría con un solo juego). **No:** sustituir o convertir DUELO PIXEL.
- **Yes:** portada `cover-billar-bolsillo`. **No:** reutilizar portadas existentes.
- **Yes:** 4 de 7 bolas por frame, sin grupos. **No:** reglas de 8 bolas ni tronera cantada.
- **Yes:** 3 vidas y 12 frames con victoria final. **No:** partida infinita.
- **Yes:** blanca que reaparece sola en (160,240). **No:** bola en mano libre.
- **Yes:** potencia por Espacio mantenido y mira con flechas. **No:** puntero ni ratón.
- **Yes:** stats `{score, lives, level}`, sin campos nuevos en el HUD. **No:** reutilizar `lines`.
- **Yes:** arte por código. **No:** sprites ni sonido.
- **Yes:** `best` y `plays` estáticos (`0` y `'0'`).

## Risks

| Riesgo                                                          | Mitigación                                                                     |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Strict Mode monta dos veces y deja dos bucles/listeners         | `destroy()` completo; criterio de salir y volver                               |
| Re-render de React en cada frame                                | `onStats` solo cuando cambia un valor                                          |
| Espacio activa el botón con foco                                | `preventDefault` y quitar foco; criterio específico                            |
| Bolas rápidas atraviesan a otras (túnel)                        | Pasos de 1/240 s: 900 px/s = 3,75 px por paso, menos que el radio              |
| Bolas solapadas o atascadas tras un choque múltiple             | Separar el solape en cada choque y limitar a 8 s el movimiento                 |
| CPU imbatible o inútil                                          | Error angular escalado por nivel (5° → 0,8°); valores ajustables en constantes |
| Turno de la CPU eterno si no encuentra tiro                     | Siempre dispara a la bola más cercana con potencia 0,5                         |
| Carga de potencia con Espacio mantenido al pausar o al arrancar | La pulsación de arranque no carga; pausar cancela sin disparar                 |
| Estado de React sobrevive al volver (`cacheComponents`)         | `ready` resetea `saved` y `saveError`, como en SPEC 06                         |
| Si SPEC 10 se implementa antes, `position` y conteos cambian    | Recalcular `position = max + 1` y las cifras de tarjetas y pestañas            |
| Puntuaciones falsas (sin anti-trampas)                          | CHECKs de rango/formato; asumido, spec futura                                  |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Anti-trampas, rate limit, moderación de nombres.
- Sonido y efectos.
- Efecto (spin), bola en mano, grupos, 8 bolas, dos jugadores.
- Apuntado con ratón o puntero.
- Skins (las aplica `skin-designer` después).
- `best` y `plays` calculados; leaderboard en detalle y home.
- Sustituir o tocar DUELO PIXEL y otros juegos simulados.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
