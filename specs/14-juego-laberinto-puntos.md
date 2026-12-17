# SPEC 14 — Juego LABERINTO NEÓN (variante A: clásico con vidas)

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 11, SPEC 12
> **Date:** 2026-12-17
> **Objective:** Añadir al catálogo el juego LABERINTO NEÓN (id `laberinto-puntos`), jugable en `/juegos/laberinto-puntos/jugar`, creado desde cero con arte por código, con HUD, controles táctiles, modal y leaderboard real en el Salón.

## Por qué existe este spec

Tema de la jam: "LABERINTO NEÓN — recoges puntos en un laberinto con 3-4 perseguidores de IA distinta y píldoras de poder". El juego es original: VOLTA, una chispa de energía de cuatro puntas, recorre los circuitos de una placa de neón recogiendo bits mientras cuatro centinelas de seguridad (RASTREADOR, INTERCEPTOR, PATRULLA y ECO), cada uno con una IA propia, intentan atraparla. Los núcleos de sobrecarga permiten formatear a los centinelas durante unos segundos. Laberintos, personajes, nombres y colores son propios; los centinelas salen de terminales en las esquinas, no de una casa central. Esta variante es la de **supervivencia**: 3 vidas, laberintos infinitos en ciclo y velocidad creciente; no añade nada al HUD. Convive con GLOTÓN (`gloton`, arena simulada, `cover-glot`), que no cambia.

Modo: **solo añadir** (`games.playable`, `GAME_REGISTRY`, `score-board`, `realBoards` y controles táctiles ya existen).

## Scope

**In:**

- Fila nueva `laberinto-puntos` en `games` por migración (`position = 13`, `playable = true`), portada `cover-laberinto-puntos` en `app/globals.css` (no reutiliza `cover-glot`).
- Motor `lib/games/laberinto-puntos.ts` sin React: canvas, bucle, teclado, `press`/`release`, callbacks. IA pura en `lib/games/laberinto-puntos-ai.ts` y laberintos en `lib/games/laberinto-puntos-mazes.ts`.
- Rejilla 32×24 celdas de 20 px (canvas lógico 640×480, 4:3). Coordenadas `(columna, fila)` desde 0.
- 3 laberintos propios en ciclo (1→2→3→1…), definidos como 24 cadenas de 32 caracteres: `#` muro, `.` bit, `o` núcleo, espacio = pasillo vacío, `P` salida de VOLTA, `T` terminal de centinela, `=` portal. Reglas comunes:
  - Borde exterior de muro salvo los portales; simetría especular izquierda-derecha (columna `c` ↔ `31 − c`).
  - Pasillos de 1 celda; sin huecos abiertos de 2×2; sin callejones sin salida (toda celda transitable, salvo las `T`, tiene al menos 2 vecinas transitables, contando el portal).
  - Terminales `T` en (1,1), (30,1), (1,22) y (30,22), con una sola salida; solo las cruzan los centinelas.
  - Salida `P` en (15,12); VOLTA empieza mirando a la izquierda.
  - Entre 220 y 260 bits por laberinto (el fichero exporta `bitCount` por laberinto).

| Laberinto     | Muros                | Núcleos `o`                       | Portales                         |
| ------------- | -------------------- | --------------------------------- | -------------------------------- |
| 1 PLACA BASE  | cian `#22E5FF`       | (1,3), (30,3), (1,20), (30,20)    | fila 11 (columnas 0 y 31)        |
| 2 NÚCLEO FRÍO | magenta `#FF3CC7`    | (6,6), (25,6), (6,17), (25,17)    | ninguno                          |
| 3 RED TRONCAL | verde `#39FF88`      | (8,2), (23,2), (8,21), (23,21)    | filas 5 y 18 (columnas 0 y 31)   |

- Movimiento por la rejilla con posición continua: VOLTA avanza sola en su dirección hasta un muro. La dirección pedida queda en cola y se aplica en el siguiente centro de celda donde sea posible; la marcha atrás se aplica al instante. Los portales llevan al lado opuesto de la misma fila.
- Velocidades en celdas/s: VOLTA `min(9, 7.5 + 0.25·(nivel − 1))`; centinelas `min(9, 6.5 + 0.35·(nivel − 1))` × su factor.
- 4 centinelas. Deciden dirección en cada centro de celda, sin marcha atrás (salvo al entrar o salir de sobrecarga, cuando todos invierten). Distancias por pasillos (BFS), empates en orden arriba, derecha, abajo, izquierda:

| Centinela   | Forma y color                 | Terminal | Sale a | Factor | Objetivo                                                                                                    |
| ----------- | ----------------------------- | -------- | ------ | ------ | ----------------------------------------------------------------------------------------------------------- |
| RASTREADOR  | triángulo lima `#C6FF3D`      | (1,1)    | 0 s    | ×0.9   | La celda de VOLTA por el camino más corto.                                                                  |
| INTERCEPTOR | rombo violeta `#9B5CFF`       | (30,1)   | 2 s    | ×1.0   | El siguiente cruce (celda con 3 o más salidas) en la dirección de VOLTA, hasta 8 celdas; si no hay, VOLTA. |
| PATRULLA    | cuadrado azul `#3D7BFF`       | (1,22)   | 4 s    | ×1.05  | Recorre en bucle los 4 núcleos (aunque ya estén comidos); persigue como RASTREADOR si VOLTA está a ≤ 6 celdas y vuelve a patrullar cuando pasa de 10. |
| ECO         | anillo blanco `#F4F4FF`       | (30,22)  | 6 s    | ×1.0   | La celda donde estaba VOLTA hace 3 s (historial muestreado 10 veces por segundo).                          |

- Núcleo: +50 puntos y **sobrecarga** de `max(2, 7 − 0.5·(nivel − 1))` s. Los centinelas activos pasan a aturdidos: contorno discontinuo gris azulado, velocidad ×0.5, dirección aleatoria en cada cruce; parpadean en blanco el último 1,5 s. Otro núcleo durante la sobrecarga reinicia el tiempo y conserva la cadena.
- Formatear un centinela aturdido (tocarlo): 200, 400, 800 y 1600 puntos en la misma sobrecarga; se desintegra y reaparece en su terminal, de donde sale a los 4 s ya normal.
- Bit: +10 puntos. Chip de datos: aparece en la salida al llegar a 70 y a 170 bits comidos del laberinto, dura 9 s y vale `100 × min(10, nivel)`.
- Limpiar todos los bits: +500, 1,5 s de muros parpadeando (sin moverse nada) y siguiente laberinto. Nivel = laberintos limpiados + 1.
- Captura: un centinela no aturdido a menos de 0,6 celdas de VOLTA. VOLTA hace cortocircuito (1 s), pierde 1 vida y todos vuelven a salida y terminales con la misma secuencia de salida (0, 2, 4, 6 s); los bits comidos se conservan.
- 3 vidas; +1 vida al llegar a 10000 puntos (una sola vez). Game over al perder la última. Sin victoria.
- Arte por código: fondo `#05060F`, muros como doble línea de neón con brillo, bits cuadrados amarillos de 4×4 px, núcleos hexágonos amarillos de 12 px que giran y laten, VOLTA chispa amarilla de 4 puntas (16 px) que rota con estela corta, centinelas de 16 px con ojo de barrido, chip como microchip verde de 14 px.
- Componente cliente `components/games/laberinto-puntos-canvas.tsx`.
- Entrada `laberinto-puntos` en `GAME_REGISTRY` (`hud: { lives: true, lines: false }`, `initial: { score: 0, lives: 3, level: 1 }`). El HUD muestra PUNTOS, VIDAS y NIVEL; `GameStats` no cambia.
- HUD React, modal "FIN DEL JUEGO", "JUGAR DE NUEVO".
- Pantalla inicial "PULSA ESPACIO" con controles; pausa con botón, `P`/`Esc` y automática.
- Controles: `←↑→↓` y `W A S D`.
- Táctil: cruceta ◀ ▲ ▼ ▶ en el gamepad (sin repetición), A y B apagados; "TOCA PARA EMPEZAR". Sin scroll en 375×667 y 667×375.
- Canvas 640×480 escalado al CRT con `devicePixelRatio`.
- Guardado real con `submitScore` y top 10 en la pestaña LABERINTO NEÓN del Salón.

**Out of scope:**

- Auth, `user_id`, anti-trampas, rate limit, moderación de nombres.
- Sonido y música.
- Gestos swipe, arrastre sobre el canvas, botones A/B.
- Skins (las añade `skin-designer` después), editor de laberintos, laberintos aleatorios, 2 jugadores.
- Textos flotantes de puntos sobre el canvas.
- `best`/`plays` calculados; leaderboard en detalle y home.
- GLOTÓN y los demás juegos con arena simulada.
- Tests automatizados.

## Data model

Migración `supabase/migrations/<timestamp>_laberinto_puntos_game.sql`:

```sql
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('laberinto-puntos', 'LABERINTO NEÓN', 'Recoge bits y esquiva a los centinelas.',
   'Guía a VOLTA, una chispa de energía, por circuitos de neón recogiendo bits. Cuatro centinelas con inteligencias distintas te persiguen; los núcleos de sobrecarga te dejan formatearlos durante unos segundos. Muévete con las flechas o WASD.',
   'ARCADE', 'cover-laberinto-puntos', 'yellow', 0, '0', 13, true);
```

Política de scores: no se crea ninguna nueva. `scores_insert_playable` (SPEC 07) acepta el juego al tener `playable = true`.

```ts
// lib/games/laberinto-puntos.ts
import type { TouchButton } from "@/lib/games/registry";

export type LaberintoStatus = "ready" | "playing" | "paused" | "over";

export type LaberintoStats = {
  score: number;
  lives: number;
  level: number;
};

export type LaberintoCallbacks = {
  onStats: (stats: LaberintoStats) => void; // solo cuando cambia algún valor
  onStatus: (status: LaberintoStatus) => void; // en cada transición
};

export type LaberintoGame = {
  pause(): void;
  resume(): void;
  end(): void; // botón FIN: fuerza "over"
  restart(): void; // partida nueva, directa a "playing"
  destroy(): void; // cancela rAF y quita listeners
  press(code: TouchButton["code"], repeat?: boolean): void;
  release(code: TouchButton["code"]): void;
};

export function createLaberinto(
  canvas: HTMLCanvasElement,
  callbacks: LaberintoCallbacks,
): LaberintoGame;
```

```ts
// lib/games/laberinto-puntos-mazes.ts
export type MazeDef = {
  name: string; // "PLACA BASE", "NÚCLEO FRÍO", "RED TRONCAL"
  wall: string; // color de muros
  rows: readonly string[]; // 24 cadenas de 32 caracteres
  bitCount: number; // 220–260
  cores: readonly [number, number][]; // 4 núcleos (col, fila)
};
export const MAZES: readonly MazeDef[]; // 3 laberintos

// lib/games/laberinto-puntos-ai.ts (funciones puras)
export function distanceMap(rows: readonly string[], from: [number, number]): Int16Array;
export function chooseDirection(/* celda, dirección actual, objetivo, laberinto */): Dir;
```

Convenciones:

- Todo el estado (VOLTA, centinelas, bits, sobrecarga, cola de dirección, historial de ECO, temporizadores, `lastTime`) vive en la instancia; sin globals de módulo mutables. `MAZES` es de solo lectura y se copia al empezar cada laberinto.
- Bucle `requestAnimationFrame` con `dt` máximo 50 ms y subpasos de 10 ms (sin atravesar centinelas); se reinicia `lastTime` al reanudar.
- El canvas no dibuja puntuación, vidas, nivel ni GAME OVER; sí laberinto, bits, núcleos, chip, VOLTA, centinelas y "PULSA ESPACIO"/"TOCA PARA EMPEZAR".
- Estados internos (`dying`, `clearing`, sobrecarga) no salen al exterior.
- Score: máximo por laberinto = 260 × 10 + 4 × 50 + 4 × 3000 + 2 × 1000 + 500 = 17300. Se acota con `Math.min(999999, score)`.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams`. La UI nueva (portada, estilos del canvas) usa el skill `frontend-design`.

1. **Migración.** Fila `laberinto-puntos` (`playable = true`, `position = 13`). `npm run db:push`, `npm run db:types`. Verificar: `select count(*) from games` = 14 y `select id from games where playable` = `asteroides`, `tetris`, `arkanoid`, `snake`, `ajolote`, `laberinto-puntos`.
2. **Catálogo y portada.** Estilo `cover-laberinto-puntos` en `app/globals.css`. Verificar: aparece en la biblioteca, `cover-glot` de GLOTÓN intacto y `/juegos/laberinto-puntos` carga (arena simulada mientras no esté en el registro).
3. **Laberintos.** `lib/games/laberinto-puntos-mazes.ts` con los 3 laberintos. Verificar con un script temporal (no se commitea): 24×32, simetría, sin 2×2 abiertos, sin callejones salvo `T`, todos los bits alcanzables desde `P`, `bitCount` correcto y entre 220 y 260, núcleos y portales en las celdas de la tabla.
4. **IA.** `lib/games/laberinto-puntos-ai.ts`: `distanceMap` (BFS con portales) y elección de dirección sin marcha atrás con el orden de empate. Verificar: `npm run build`.
5. **Motor.** `lib/games/laberinto-puntos.ts` con `createLaberinto`: movimiento, cola de dirección, portales, 4 centinelas con salida escalonada, sobrecarga, cadena de formateo, chip, captura, vidas, vida extra, ciclo de laberintos. Estado `ready` inicial. Verificar: `npm run build`.
6. **Componente.** `components/games/laberinto-puntos-canvas.tsx` (client), patrón de `snake-canvas.tsx`: motor en `useEffect`, `useEffectEvent` para callbacks, `destroy()` al desmontar, instancia en `gameRef`.
7. **Registro y HUD.** Entrada en `lib/games/registry.ts` con `touch: [LEFT, arriba, abajo, RIGHT]`. Verificar: partida completa; el HUD muestra PUNTOS, VIDAS y NIVEL; los demás juegos iguales.
8. **Teclado y pausa.** `handlePress`/`handleRelease` compartidos por teclado y `press`/`release`; `P`/`Esc` alternan pausa; `preventDefault` en flechas y Espacio solo en `ready`/`playing`; pausa en `visibilitychange` y `blur`; limpiar la cola de dirección al pausar; sobrecarga, chip y salidas de centinelas congelados en pausa.
9. **Escalado y táctil.** Clase 4:3 con `devicePixelRatio`; "TOCA PARA EMPEZAR" con `matchMedia(TOUCH_QUERY)` y sin ayuda de teclado. Verificar: partida completa sin teclado y sin scroll en 375×667 y 667×375.
10. **Leaderboard.** Verificar que `submitScore` acepta `laberinto-puntos` (vía `playable`) y que el Salón muestra su pestaña con `getTopScores("laberinto-puntos", 10)` en `<Suspense>`.
11. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `games` tiene 14 filas; `playable = true` solo en `asteroides`, `tetris`, `arkanoid`, `snake`, `ajolote` y `laberinto-puntos`.
- [ ] `/juegos/laberinto-puntos/jugar` muestra "PULSA ESPACIO" con los controles; nada se mueve hasta pulsarlo.
- [ ] `←↑→↓` y `W A S D` cambian la dirección de VOLTA; la página no hace scroll con flechas ni Espacio durante la partida.
- [ ] La partida empieza en PLACA BASE con 0 puntos, 3 vidas y nivel 1; VOLTA en (15,12) mirando a la izquierda y los 4 centinelas en sus terminales.
- [ ] Los 3 laberintos son de 32×24, simétricos, sin callejones salvo las terminales, con 220–260 bits alcanzables y núcleos y portales en las celdas de la tabla.
- [ ] Un giro pedido antes de un cruce se aplica en el cruce; la marcha atrás es inmediata; VOLTA se detiene contra un muro sin perder la dirección pedida.
- [ ] Los portales de PLACA BASE (fila 11) y RED TRONCAL (filas 5 y 18) llevan al lado opuesto a VOLTA y a los centinelas; NÚCLEO FRÍO no tiene portales.
- [ ] Los centinelas salen a los 0, 2, 4 y 6 s; nunca entra VOLTA en una terminal.
- [ ] RASTREADOR sigue el camino más corto; INTERCEPTOR se adelanta al siguiente cruce; PATRULLA recorre los núcleos y persigue solo a ≤ 6 celdas; ECO pasa por donde estuvo VOLTA 3 s antes.
- [ ] Velocidades en nivel 1: VOLTA 7,5 celdas/s y centinelas 6,5 × factor; ambas suben por nivel hasta 9.
- [ ] Bit +10; núcleo +50 y sobrecarga de 7 s en nivel 1 (mín. 2 s); los centinelas invierten, van al 50 % y parpadean el último 1,5 s.
- [ ] Formatear en una misma sobrecarga suma 200, 400, 800 y 1600; el centinela vuelve a su terminal y sale a los 4 s.
- [ ] El chip aparece en la salida a los 70 y 170 bits, dura 9 s y suma 100 × nivel (máx. 1000).
- [ ] Limpiar los bits suma 500, sube el nivel y carga el siguiente laberinto; tras RED TRONCAL vuelve PLACA BASE.
- [ ] Una captura resta 1 vida y reinicia posiciones sin reponer bits; a los 10000 puntos se gana 1 vida una sola vez.
- [ ] Al perder la última vida o pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios y las letras W A S D y P); con `ANA`, "GUARDAR PUNTUACIÓN" muestra `PUNTUACIÓN GUARDADA_` y existe una fila `player_name='ANA'`, `game_id='laberinto-puntos'` con el score del HUD.
- [ ] Esa puntuación aparece en la pestaña LABERINTO NEÓN de `/salon` sin vaciar caché a mano; orden `score desc`, máximo 10, empate: la más antigua primero.
- [ ] Con `scores` vacía para el juego: "SIN PUNTUACIONES AÚN".
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica; con la BD inaccesible el modal muestra un error y permite reintentar.
- [ ] Un `insert` directo con la publishable key de score negativo, >999999 o `game_id` de juego no `playable` (p. ej. `gloton`) es rechazado; `update`/`delete` rechazados.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, 3 vidas, nivel 1 y PLACA BASE completo, directo a `playing`.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan el juego, la sobrecarga y el chip ("EN PAUSA"); al reanudar nada salta.
- [ ] Tras PAUSA/REANUDAR con el ratón, Espacio no vuelve a pausar.
- [ ] El canvas mantiene 4:3 sin desbordar el CRT a 1440 px y 375 px.
- [ ] En emulación táctil la cruceta ◀ ▲ ▼ ▶ está activa y A/B apagados; se lee "TOCA PARA EMPEZAR"; partida completa sin teclado (salvo el nombre) y sin scroll en 375×667 y 667×375.
- [ ] Salir y volver no duplica bucle ni listeners (las velocidades no cambian).
- [ ] El canvas no dibuja puntuación, vidas, nivel ni GAME OVER.
- [ ] No se reproduce ningún sonido.
- [ ] Asteroides, Tetris, Arkanoid, Snake, Ajolote, GLOTÓN y los demás juegos con arena simulada se comportan igual que antes.
- [ ] La biblioteca muestra 14 tarjetas, el chip `ARCADE` pasa de 7 a 8 y el Salón tiene 14 pestañas (sustituye las cifras 12 y 6 de SPEC 09; con AJOLOTE el catálogo ya estaba en 13 y 7).
- [ ] `/juegos/laberinto-puntos` muestra título, descripción y leaderboard; la tarjeta usa `cover-laberinto-puntos`.
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes:** juego nuevo `laberinto-puntos`, `ARCADE`, `yellow`. **No:** convertir o sustituir GLOTÓN.
- **Yes:** identidad propia (VOLTA, centinelas geométricos con nombres, colores y IAs propias, terminales en las esquinas, 3 laberintos propios). **No:** personajes, colores, nombres, laberintos ni sonidos de juegos existentes.
- **Yes:** 3 vidas, vida extra a 10000 y laberintos infinitos en ciclo. **No:** reloj, combo ni victoria final.
- **Yes:** IA por distancias BFS sobre la rejilla. **No:** distancia en línea recta ni modos globales de dispersión.
- **Yes:** rejilla 32×24 de 20 px y canvas 640×480. **No:** laberintos aleatorios.
- **Yes:** HUD sin campos nuevos. **No:** dibujar stats en el canvas.
- **Yes:** cruceta táctil sin repetición (la dirección queda en cola). **No:** swipe ni A/B.
- **Yes:** sonido fuera de alcance; "PULSA ESPACIO" inicial; "JUGAR DE NUEVO" directo.
- **Yes:** `best` y `plays` estáticos (`0` y `'0'`).

## Risks

| Riesgo                                                          | Mitigación                                                              |
| --------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Strict Mode monta dos veces y deja dos bucles/listeners         | `destroy()` completo; criterio de salir y volver                        |
| Re-render de React en cada frame                                | `onStats` solo cuando cambia un valor                                   |
| Espacio activa el botón con foco                                | `preventDefault` y quitar foco; criterio específico                     |
| VOLTA y un centinela se cruzan sin colisión a alta velocidad    | Subpasos de 10 ms y umbral de 0,6 celdas                                |
| Centinela atascado o en bucle por error en el laberinto         | Script de validación del paso 3; sin callejones salvo terminales        |
| Coste de BFS en cada decisión                                   | Rejilla de 768 celdas; un mapa por objetivo y celda, recalculado solo al cambiar |
| Laberinto demasiado parecido a uno existente                    | Terminales en esquinas, sin casa central, simetría y portales propios   |
| Captura injusta al reaparecer                                   | Centinelas reiniciados en terminales con salida escalonada              |
| Táctil: giro perdido por pulsar antes del cruce                 | Cola de dirección que se aplica en el siguiente cruce posible           |
| Estado de React sobrevive al volver (`cacheComponents`)         | `ready` resetea `saved` y `saveError`, como en SPEC 06                  |
| Cifras del catálogo cambian si se implementa antes otro juego   | Recalcular `position` y conteos con el catálogo vigente al implementar  |
| Puntuaciones falsas (sin anti-trampas)                          | CHECKs de rango/formato; asumido, spec futura                           |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Anti-trampas, rate limit, moderación de nombres.
- Sonido y música.
- Swipe, arrastre, botones A/B, 2 jugadores.
- Skins, editor de laberintos, laberintos aleatorios, textos flotantes de puntos.
- `best` y `plays` calculados; leaderboard en detalle y home.
- Tocar GLOTÓN u otros juegos simulados.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
