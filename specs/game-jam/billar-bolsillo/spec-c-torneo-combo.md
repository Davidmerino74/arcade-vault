# SPEC 14 — Juego BILLAR RÁPIDO (variante C: torneo de 5 rivales con orden y combo)

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 09, SPEC 11, SPEC 12
> **Date:** 2026-12-17
> **Objective:** Añadir al catálogo el juego BILLAR RÁPIDO (id `billar-bolsillo`), jugable en `/juegos/billar-bolsillo/jugar`, un torneo contra 5 rivales de CPU con 7 bolas, 6 troneras, colisiones elásticas, bolas que se embolsan en orden y un multiplicador de combo, creado desde cero con el arte dibujado por código, con HUD, controles táctiles, modal y leaderboard real en el Salón.

## Por qué existe este spec

Tema de la jam: "BILLAR RÁPIDO — 7 bolas y 6 troneras contra CPU con colisiones elásticas". Es el segundo juego `VERSUS` del catálogo (el primero, DUELO PIXEL, es una arena simulada) y el primero con física de colisiones real. Esta variante es un **torneo por niveles con combos**: 5 rivales de dificultad creciente, las bolas deben tocarse en orden 1→7 (la 7, dorada, decide la mesa) y cada bola embolsada seguida en tu turno sube un multiplicador de ×1 a ×5. Tienes 3 vidas: cada mesa perdida cuesta una. Añade el stat `combo` al HUD como campo opcional (patrón `length` de SPEC 09).

Modo: **solo añadir** (`games.playable`, `GAME_REGISTRY`, `score-board`, `realBoards` y el gamepad táctil ya existen).

## Scope

**In:**

- Fila nueva `billar-bolsillo` en `games` por migración (`position = 13`, `playable = true`), portada `cover-billar-bolsillo` en `app/globals.css` (no existe ninguna portada de billar).
- Motor `lib/games/billar-bolsillo.ts` sin React: canvas, física, bucle de paso fijo, teclado, `press`/`release`, callbacks.
- Mesa en canvas lógico 640×480 (4:3): marco de 40 px y zona de juego de 560×400 entre (40,40) y (600,440), tapete verde azulado oscuro con borde cian neón.
- 6 troneras de radio 22 px: esquinas (40,40), (600,40), (40,440), (600,440) y laterales (320,40) y (320,440).
- 8 bolas de radio 12 px y masa igual: la blanca y 7 numeradas (la 7 es la **bola dorada**). Posiciones iniciales: blanca en (160,240); bola 7 en (440,240); bolas 1–6 a 25 px del centro en los ángulos 0°, 60°, …, 300° (la bola k en `(440 + 25·cos(60°·(k−1)), 240 + 25·sin(60°·(k−1)))`).
- Física: pasos fijos de 1/240 s (`dt` del frame limitado a 50 ms); choque bola-bola elástico (restitución 1, se intercambian las componentes normales); bandas con restitución 0,8 (el centro de la bola queda confinado a [52,588]×[52,428]); fricción como deceleración constante de 200 px/s²; una bola con velocidad < 10 px/s se detiene; sin efecto ni giro. Si el movimiento supera 8 s, todas las bolas se detienen.
- Embolsado: el centro de una bola llega a ≤ 22 px del centro de una tronera; la bola desaparece (la blanca vuelve al punto de saque).
- Turno del jugador:
  - `←`/`→` giran la mira a 100°/s (izquierda = antihorario); `↑`/`↓` afinan a 25°/s (arriba = antihorario).
  - Al empezar tu turno la mira apunta a la bola de menor número en la mesa.
  - Guía punteada desde la blanca hasta el primer contacto (máx. 320 px).
  - Mantener Espacio carga la potencia: barra que sube de 0 a 100 % en 0,8 s y baja en 0,8 s (ida y vuelta). Soltar dispara con velocidad `150 + 750 × potencia` px/s (150–900 px/s). La pulsación de Espacio que arranca la partida no carga potencia.
  - Pausar con Espacio mantenido cancela la carga sin disparar.
- Turno de la CPU (entradas ignoradas): apunta durante el tiempo del rival y dispara. Algoritmo: solo considera la bola legal (la de menor número); para cada tronera calcula el punto fantasma `G = bola − 24·unitario(tronera − bola)`; descarta el par si la trayectoria blanca→G pasa a < 23 px del centro de otra bola o si el ángulo de corte supera 75°; elige el de menor `dist(blanca,G) + dist(bola,tronera)`; potencia `clamp(0.3 + suma/1200; 0.3; 1)`; sin par válido, golpea la bola legal con potencia 0.5. Error angular uniforme según el rival.
- Rivales (nivel = rival, 1–5):

  | Nivel | Tiempo de apuntado | Error angular |
  | ----- | ------------------ | ------------- |
  | 1     | 1,2 s              | ±6,0°         |
  | 2     | 1,0 s              | ±4,0°         |
  | 3     | 0,8 s              | ±2,5°         |
  | 4     | 0,6 s              | ±1,2°         |
  | 5     | 0,5 s              | ±0,6°         |

- Reglas de la mesa (bolas en orden):
  - El primer contacto de la blanca debe ser con la bola de menor número que quede en la mesa. Cualquier bola embolsada en un tiro sin falta suma para quien tira.
  - Quien embolsa al menos una bola sin falta repite turno; si no, pasa al rival al detenerse todas las bolas.
  - Falta: primer contacto con otra bola, ningún contacto o blanca embolsada. Pasa el turno y, si la haces tú, −100 puntos (sin bajar de 0) y el combo vuelve a ×1. En una falta las bolas 1–6 embolsadas quedan fuera sin puntos y la bola 7, si se embolsó, se recoloca en (440,240) o en el hueco libre más cercano.
  - La mesa la gana quien embolsa la bola 7 en un tiro sin falta.
  - La blanca embolsada reaparece en (160,240); si está ocupado, en el primer hueco libre probando desplazamientos verticales de 26 px alternando arriba y abajo.
  - Saca (rompe) el jugador en la primera mesa; el saque alterna en cada mesa nueva.
- Combo: el stat `combo` es el multiplicador de la próxima bola tuya (empieza en 1, máximo 5). Cada bola embolsada sin falta en tu turno puntúa `100 × combo` y después `combo = min(5, combo + 1)`. Al pasar el turno, fallar o cometer falta vuelve a 1. El turno de la CPU no cambia el combo del jugador.
- Puntuación: bola `100 × combo` (100, 200, 300, 400, 500, 500, 500); +50 planos si la bola tocó una banda antes de entrar; mesa ganada `+500 + 200 × nivel`; torneo completado (ganar el nivel 5) `+2000`; falta −100. Máximo por mesa: 2500 + 350 + 1500 = 4350 (7 bolas seguidas, todas de banda, nivel 5).
- Vidas y torneo: 3 vidas. Si la CPU embolsa la bola 7 legalmente pierdes la mesa: −1 vida y repites el mismo rival con rack nuevo. Ganar la mesa sube al rival siguiente. Ganar el nivel 5 termina la partida (victoria) y 0 vidas la termina (derrota); ambos van a `over`. Como máximo se juegan 8 mesas (5 ganadas y 3 perdidas).
- Canvas dibuja solo elementos de juego: mesa, bolas (la 7 en dorado), guía, barra de potencia (raíl inferior izquierdo), rótulo "TU TURNO"/"TURNO CPU" (raíl inferior derecho) y las fichas 1–7 del raíl superior (encendidas las que quedan en mesa, apagadas las embolsadas).
- Componente cliente `components/games/billar-bolsillo-canvas.tsx`.
- Entrada `billar-bolsillo` en `GAME_REGISTRY` con `hud: { lives: true, lines: false, combo: true }`, `initial: { score: 0, lives: 3, level: 1, combo: 1 }` y `touch` (ver Data model). `GameStats` gana `combo?: number` y `hud` gana `combo?: boolean` (opcionales: los demás juegos no cambian). El HUD muestra PUNTOS, VIDAS, NIVEL y COMBO.
- Modal "FIN DEL JUEGO", "JUGAR DE NUEVO".
- Pantalla inicial "PULSA ESPACIO" con controles; "TOCA PARA EMPEZAR" en táctil; pausa con botón, `P`/`Esc` y automática.
- Controles de teclado: `←↑→↓` y `Espacio`. Táctil: cruceta de 4 direcciones y botón A "TIRO" (mantener y soltar).
- Canvas 640×480 escalado al CRT con `devicePixelRatio`.
- Guardado real con `submitScore` y top 10 en la pestaña BILLAR RÁPIDO del Salón.

**Out of scope:**

- Auth, `user_id`, anti-trampas, rate limit, moderación de nombres.
- Sonido y música.
- Efecto (spin), bola en mano libre, grupos lisas/rayadas, reglas de 8 bolas.
- Más de 5 rivales, nombres o personajes de rivales, torneo con rondas eliminatorias.
- Dos jugadores, apuntado con ratón o puntero.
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
  combo?: number; // multiplicador vigente, 1–5
};
// GameEntry.hud: { lives: boolean; lines: boolean; length?: boolean; combo?: boolean }

"billar-bolsillo": {
  touch: [
    LEFT,
    { code: "ArrowUp", ariaLabel: "Afinar a la izquierda", zone: "pad" },
    { code: "ArrowDown", ariaLabel: "Afinar a la derecha", zone: "pad" },
    RIGHT,
    { code: "Space", label: "TIRO", ariaLabel: "Cargar potencia y disparar", zone: "action", slot: "a" },
  ],
  Canvas: BillarCanvas,
  hud: { lives: true, lines: false, combo: true },
  initial: { score: 0, lives: 3, level: 1, combo: 1 },
},
```

```ts
// lib/games/billar-bolsillo.ts
export type BillarStatus = "ready" | "playing" | "paused" | "over";

export type BillarStats = {
  score: number;
  lives: number;
  level: number; // rival actual, 1–5
  combo: number; // 1–5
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

`lib/games/billar-bolsillo-rivals.ts` exporta la tabla tipada de los 5 rivales (`aimTime`, `errorDeg`).

Convenciones:

- Todo el estado (bolas, velocidades, turno, mira, potencia, combo, rival, CPU, acumulador, teclas, `lastTime`) vive dentro de la instancia; sin globals de módulo mutables.
- Bucle `requestAnimationFrame` con acumulador de pasos fijos de 1/240 s; el tiempo de apuntado de la CPU avanza con `dt`, no con `setTimeout`; se reinicia `lastTime` al reanudar y se limpian las teclas al pausar. Teclado y `press`/`release` comparten `handlePress`/`handleRelease`.
- El canvas no dibuja puntuación, vidas, nivel, combo, GAME OVER ni victoria; sí mesa, bolas, guía, potencia, rótulo de turno, fichas del orden y "PULSA ESPACIO"/"TOCA PARA EMPEZAR".
- Victoria y derrota pasan a `over`; el estado "win" no sale al exterior.
- Score máximo: como mucho 8 mesas × 4350 + 5 victorias × (500 + 200 × nivel, ≤ 1500) + 2000 ≈ 45 000 como cota holgada; se acota con `Math.min(999999, score)`.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams`. La UI nueva (portada, estilos del canvas, stat COMBO del HUD, "TOCA PARA EMPEZAR") usa el skill `frontend-design`.

1. **Migración.** Fila `billar-bolsillo` (`playable = true`, `position = 13`). `npm run db:push`, `npm run db:types`. Verificar: `select count(*) from games` = 14 y `select id from games where playable` = `asteroides`, `tetris`, `arkanoid`, `snake`, `ajolote`, `billar-bolsillo`.
2. **Portada.** Estilo `cover-billar-bolsillo` en `app/globals.css`. Verificar: aparece en la biblioteca y `/juegos/billar-bolsillo` carga (arena simulada mientras no esté en el registro); `cover-duelo` intacto.
3. **Motor: física.** `lib/games/billar-bolsillo.ts`: bolas, pasos fijos, choques elásticos, bandas, fricción, troneras. Verificar: `npm run build`; un impacto frontal transfiere toda la velocidad.
4. **Motor: reglas.** Contacto en orden, faltas, bola dorada, recolocación, turnos, vidas, rivales y victoria del torneo. Verificar: tocar primero una bola que no es la menor es falta.
5. **Motor: combo y puntuación.** Multiplicador ×1–×5, tiros de banda, bonus de mesa y de torneo. Verificar: 7 bolas seguidas puntúan 100, 200, 300, 400, 500, 500, 500.
6. **Motor: CPU.** Algoritmo y tabla `billar-bolsillo-rivals.ts`. Verificar: el rival 1 falla más que el 5.
7. **Componente.** `components/games/billar-bolsillo-canvas.tsx` (client): motor en `useEffect`, `useEffectEvent` para callbacks, `destroy()` al desmontar, `gameRef`, devuelve solo el `<canvas>`.
8. **Registro y HUD.** Entrada en `lib/games/registry.ts`; `GameStats.combo?` y `hud.combo?`; `components/game-player.tsx` muestra COMBO (`×N`) cuando `hud.combo`. Verificar: el HUD muestra PUNTOS, VIDAS, NIVEL y COMBO; los demás juegos iguales.
9. **Teclado y pausa.** `←↑→↓` y Espacio; `P`/`Esc` alternan pausa; `preventDefault` en flechas y Espacio solo en `ready`/`playing`; pausa en `visibilitychange` y `blur`; limpiar teclas y cancelar la carga al pausar.
10. **Escalado y táctil.** Clase 4:3 del canvas con `devicePixelRatio` y redimensionado; `press`/`release` en el motor; "TOCA PARA EMPEZAR" con `TOUCH_QUERY` (`lib/games/touch.ts`) y sin ayuda de teclado. Verificar: partida completa sin teclado y sin scroll en 375×667 y 667×375.
11. **Leaderboard.** Verificar que `submitScore` acepta `billar-bolsillo` y que el Salón muestra su pestaña con `getTopScores("billar-bolsillo", 10)` en `<Suspense>`.
12. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `games` tiene 14 filas; `playable = true` solo en `asteroides`, `tetris`, `arkanoid`, `snake`, `ajolote` y `billar-bolsillo`; la fila nueva es `VERSUS`, `cyan`, `cover-billar-bolsillo`, `position = 13`.
- [ ] `/juegos/billar-bolsillo/jugar` muestra "PULSA ESPACIO" con los controles; nada se mueve hasta pulsarlo.
- [ ] La mesa tiene 6 troneras (4 esquinas y 2 laterales), 8 bolas (blanca y 7 numeradas) y la bola 7, dorada, está en el centro del hexágono de 6 bolas.
- [ ] `←`/`→` giran la mira (una vuelta completa en 3,6 s ± 0,3 s); `↑`/`↓` afinan más despacio; la guía punteada llega al primer contacto con 320 px como máximo.
- [ ] Mantener Espacio hace subir y bajar la barra de potencia (0 → 100 % en 0,8 s); soltar dispara; la página no hace scroll con flechas ni Espacio durante la partida.
- [ ] Con potencia 100 % la blanca sale a 900 px/s y con 0 % a 150 px/s (± 5 %).
- [ ] En un impacto frontal blanca → bola, la blanca queda parada y la bola sale con la velocidad previa de la blanca (± 2 %); tras un rebote perpendicular en banda la velocidad es el 80 % de la previa (± 2 %).
- [ ] Una bola se embolsa cuando su centro llega a 22 px de una tronera; la blanca embolsada reaparece en (160,240) o en el hueco libre más próximo.
- [ ] La partida empieza con 0 puntos, 3 vidas, nivel 1 y COMBO ×1.
- [ ] Tocar primero una bola que no es la de menor número, no tocar ninguna o embolsar la blanca es falta: pasa el turno, resta 100 puntos al jugador (sin bajar de 0) y el combo vuelve a ×1.
- [ ] Embolsar una bola sin falta mantiene el turno; no embolsar ninguna lo pasa cuando todas las bolas se detienen.
- [ ] Siete bolas seguidas en un turno puntúan 100, 200, 300, 400, 500, 500 y 500 y el HUD muestra COMBO de ×1 a ×5 sin pasar de ×5.
- [ ] Una bola que toca banda antes de entrar suma 50 puntos planos adicionales (sin multiplicar).
- [ ] Una bola 7 embolsada en una falta se recoloca en (440,240) o el hueco libre más cercano y la mesa sigue.
- [ ] Ganar la mesa (embolsar la 7 sin falta) suma `500 + 200 × nivel` y sube al siguiente rival; el saque alterna.
- [ ] Si la CPU embolsa la 7 sin falta, el jugador pierde 1 vida y repite el mismo nivel con rack nuevo; con 0 vidas se abre el modal.
- [ ] El rival 1 apunta durante 1,2 s con error ±6° y el rival 5 durante 0,5 s con error ±0,6°; los niveles intermedios siguen la tabla de Scope; durante el turno de la CPU las teclas no tienen efecto.
- [ ] Ganar el nivel 5 suma 2000 y abre el modal (victoria) con la puntuación del HUD.
- [ ] Al terminar o al pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios); con `ANA`, "GUARDAR PUNTUACIÓN" muestra `PUNTUACIÓN GUARDADA_` y existe una fila `player_name='ANA'`, `game_id='billar-bolsillo'` con el score del HUD.
- [ ] Esa puntuación aparece en la pestaña BILLAR RÁPIDO de `/salon` sin vaciar caché a mano; orden `score desc`, máximo 10, empate: la más antigua primero.
- [ ] Con `scores` vacía para el juego: "SIN PUNTUACIONES AÚN".
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica; con la BD inaccesible el modal muestra un error y permite reintentar.
- [ ] Un `insert` directo con la publishable key de score negativo, >999999 o `game_id` de juego no `playable` (p. ej. `duelo-pixel`) es rechazado; `update`/`delete` rechazados.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, 3 vidas, nivel 1 y COMBO ×1, directo a `playing`.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan bolas, mira y CPU ("EN PAUSA"); al reanudar nada salta y una carga de potencia en curso se cancela sin disparar.
- [ ] Tras PAUSA/REANUDAR con el ratón, Espacio no vuelve a pausar.
- [ ] El canvas mantiene 4:3 sin desbordar el CRT a 1440 px y 375 px.
- [ ] En emulación táctil el gamepad muestra la cruceta de 4 direcciones y el botón A "TIRO" (B apagado); el canvas muestra "TOCA PARA EMPEZAR" y no la ayuda de teclado; mantener A carga la potencia y soltarlo dispara.
- [ ] Una partida completa se juega sin teclado y sin scroll en 375×667 y 667×375.
- [ ] Salir y volver no duplica bucle ni listeners (la velocidad de las bolas no cambia).
- [ ] El canvas no dibuja puntuación, vidas, nivel, combo, GAME OVER ni victoria.
- [ ] No se reproduce ningún sonido.
- [ ] Asteroides, Tetris, Arkanoid, Snake, Ajolote, DUELO PIXEL y los demás juegos se comportan igual que antes y su HUD no muestra COMBO; el "GUARDAR PUNTUACIÓN" de los simulados sigue siendo mock.
- [ ] La biblioteca muestra 14 tarjetas, el chip `VERSUS` pasa de 1 a 2 y el Salón tiene 14 pestañas (sustituye las cifras 13 y 1 de SPEC 09 por las del catálogo actual).
- [ ] `/juegos/billar-bolsillo` muestra título, descripción y leaderboard mock; la tarjeta usa `cover-billar-bolsillo`.
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes:** juego nuevo `billar-bolsillo`, `VERSUS` y `cyan` (categoría con un solo juego). **No:** sustituir o convertir DUELO PIXEL.
- **Yes:** portada `cover-billar-bolsillo`. **No:** reutilizar portadas existentes.
- **Yes:** bolas en orden 1→7 y bola dorada que decide la mesa. **No:** grupos ni reglas de 8 bolas.
- **Yes:** combo ×1–×5 por bolas seguidas en tu turno. **No:** multiplicador que sobreviva al cambio de turno.
- **Yes:** torneo de 5 rivales con 3 vidas y victoria final. **No:** partida infinita ni nombres de rivales.
- **Yes:** blanca que reaparece sola en (160,240). **No:** bola en mano libre.
- **Yes:** `combo` como campo opcional en `GameStats` y `hud`. **No:** dibujarlo en el canvas ni reutilizar `lines`.
- **Yes:** arte por código. **No:** sprites ni sonido.
- **Yes:** `best` y `plays` estáticos (`0` y `'0'`).

## Risks

| Riesgo                                                       | Mitigación                                                        |
| ------------------------------------------------------------ | ----------------------------------------------------------------- |
| Strict Mode monta dos veces y deja dos bucles/listeners      | `destroy()` completo; criterio de salir y volver                  |
| Re-render de React en cada frame                             | `onStats` solo cuando cambia un valor                             |
| Espacio activa el botón con foco                             | `preventDefault` y quitar foco; criterio específico               |
| Bolas rápidas atraviesan a otras (túnel)                     | Pasos de 1/240 s: 900 px/s = 3,75 px por paso, menos que el radio |
| Bolas solapadas o atascadas tras un choque múltiple          | Separar el solape en cada choque y limitar a 8 s el movimiento    |
| Regla del orden confusa para el jugador                      | Fichas 1–7 en el raíl superior y mira inicial sobre la bola legal |
| CPU sin tiro limpio a la bola legal                          | Golpea la bola legal con potencia 0,5; nunca queda sin disparar   |
| Combo desmedido por embolsar siete seguidas                  | Tope ×5 y puntuación acotada con `Math.min(999999, score)`        |
| Bola 7 embolsada en falta deja la mesa sin decidir           | Recolocación en (440,240) o el hueco libre más cercano            |
| Estado de React sobrevive al volver (`cacheComponents`)      | `ready` resetea `saved` y `saveError`, como en SPEC 06            |
| Si SPEC 10 se implementa antes, `position` y conteos cambian | Recalcular `position = max + 1` y las cifras de tarjetas y pestañas |
| Puntuaciones falsas (sin anti-trampas)                       | CHECKs de rango/formato; asumido, spec futura                     |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Anti-trampas, rate limit, moderación de nombres.
- Sonido y efectos.
- Efecto (spin), bola en mano, grupos, 8 bolas, dos jugadores.
- Más rivales, nombres de rivales, rondas eliminatorias.
- Apuntado con ratón o puntero.
- Skins (las aplica `skin-designer` después).
- `best` y `plays` calculados; leaderboard en detalle y home.
- Sustituir o tocar DUELO PIXEL y otros juegos simulados.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
