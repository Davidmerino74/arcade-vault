# SPEC 05 — Juego Asteroides

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-12-14
> **Objective:** Añadir al catálogo el juego nuevo ASTEROIDES (id `asteroides`), jugable en `/juegos/asteroides/jugar`, portando `references/started-games/02-asteroids/` a un módulo TypeScript integrado con el HUD y el modal de la plataforma.

## Por qué existe este spec

SPEC 01 dejó el reproductor con una arena decorativa y puntuación simulada. El juego de Asteroids ya existe en JavaScript (canvas, globals, sin bundler). Este spec lo adapta a la plataforma y fija el patrón motor + componente para los siguientes juegos.

## Scope

**In:**

- Entrada nueva en `GAMES` (`lib/games.ts`), independiente de ROCAS, al final del array (ver Data model). Portada propia `cover-asteroides` en `app/globals.css`.
- Motor en `lib/games/asteroids.ts`, sin dependencias de React: canvas, bucle, teclado y callbacks.
- Gameplay idéntico al original: nave, disparo, asteroides en 3 tamaños (20/50/100 puntos), partículas, power-up de disparo triple (3x), 3 vidas, invencibilidad de 3 s, niveles (`3 + nivel` asteroides).
- Componente cliente que monta el motor en el CRT del reproductor, solo para `id === "asteroides"`.
- HUD React con puntuación, vidas y nivel reales.
- Game over abre el modal "FIN DEL JUEGO" existente; "JUGAR DE NUEVO" reinicia el motor.
- Pantalla inicial "PULSA ESPACIO" con los controles.
- Pausa: botón PAUSA/REANUDAR, teclas `P` / `Esc`, y automática al ocultar la pestaña o perder el foco la ventana.
- Canvas lógico 800×600 escalado al CRT manteniendo 4:3, nítido en pantallas HiDPI.
- Aspecto original: vectorial blanco sobre negro, power-up cian, llama naranja.
- Aviso "REQUIERE TECLADO" en dispositivos táctiles.
- Detalle `/juegos/asteroides` y pestaña en el Salón, generados desde `GAMES` con datos mock como los demás.

**Out of scope (para specs futuros):**

- Guardar puntuaciones (Supabase, `localStorage`) y ranking real. "GUARDAR PUNTUACIÓN" sigue siendo mock.
- "Mejor global", "Partidas" y leaderboard reales.
- Controles táctiles y gamepad.
- Sonido.
- OVNIs, hiperespacio u otras mecánicas nuevas.
- Recolorear el juego con los tokens neón.
- ROCAS y los demás juegos: no cambian (arena simulada).
- Tests automatizados.

## Data model

Sin persistencia. Entrada de catálogo y contrato entre motor y React.

```ts
// lib/games.ts — nuevo elemento de GAMES
{
  id: "asteroides",
  title: "ASTEROIDES",
  short: "Sobrevive al campo de asteroides.",
  long: "Pilota tu nave en un espacio sin bordes. Dispara para partir los asteroides en fragmentos cada vez más pequeños y atrapa el disparo triple cuando aparezca.",
  cat: "SHOOTER",
  cover: "cover-asteroides",
  color: "cyan",
  best: 0,
  plays: "0",
}
```

```ts
// lib/games/asteroids.ts
export type AsteroidsStatus = "ready" | "playing" | "paused" | "over";

export type AsteroidsStats = {
  score: number;
  lives: number;
  level: number;
};

export type AsteroidsCallbacks = {
  onStats: (stats: AsteroidsStats) => void; // solo cuando cambia algún valor
  onStatus: (status: AsteroidsStatus) => void; // en cada transición
};

export type AsteroidsGame = {
  pause(): void;
  resume(): void;
  end(): void; // botón FIN: fuerza "over"
  restart(): void; // partida nueva, directa a "playing"
  destroy(): void; // cancela rAF y quita listeners y observers
};

export function createAsteroids(
  canvas: HTMLCanvasElement,
  callbacks: AsteroidsCallbacks,
): AsteroidsGame;
```

Convenciones:

- Todo el estado vive dentro de la instancia; ningún global de módulo mutable.
- El estado `dead` (espera de 2 s al perder una vida) es interno: hacia fuera sigue siendo `playing`.
- El motor no dibuja puntuación, vidas, nivel ni GAME OVER. En el canvas solo quedan el contador `3x` y la pantalla "PULSA ESPACIO".

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components y `cacheComponents`.

1. **Catálogo.** Añadir la entrada `asteroides` a `GAMES` y el estilo `cover-asteroides`. Verificar: aparece en la biblioteca y `/juegos/asteroides` carga (arena aún simulada).
2. **Motor.** Portar `game.js` a `lib/games/asteroids.ts` tipado, con `createAsteroids` y el contrato de arriba. Sin HUD ni overlay de game over en el canvas; quitar el reinicio con Espacio. Verificar: `npm run build` compila; la app no cambia.
3. **Componente.** Crear `components/games/asteroids-canvas.tsx` (client): `<canvas>`, crea el motor en `useEffect`, llama a `destroy()` al desmontar y expone la instancia al padre.
4. **Integración.** En `components/game-player.tsx`, si `id === "asteroides"` renderizar el canvas en lugar de `.game-arena` y alimentar el HUD con `onStats`; desactivar la puntuación simulada para ese juego. PAUSA/REANUDAR, FIN y "JUGAR DE NUEVO" llaman al motor; `over` abre el modal. Verificar: partida completa jugable; los otros juegos igual que antes.
5. **Teclado.** `P` / `Esc` alternan pausa. `preventDefault` en flechas y Espacio solo en `ready` y `playing`, para poder escribir en el modal. Espacio no debe activar un botón con foco. Al pausar o perder el foco, limpiar las teclas pulsadas.
6. **Pausa automática.** Pausar en `visibilitychange` (oculta) y `blur` de ventana. Al reanudar, reiniciar el `lastTime` del bucle. No se reanuda sola.
7. **Escalado y táctil.** Ajustar el canvas al CRT en 4:3 con `devicePixelRatio` y redimensionado; estilos en `app/globals.css`. Aviso "REQUIERE TECLADO" con `@media (hover: none) and (pointer: coarse)`.
8. **Limpieza.** Ejecutar `npm run lint` y `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/juegos/asteroides/jugar` muestra "PULSA ESPACIO" con los controles; nada se mueve hasta pulsarlo.
- [ ] `←` `→` rotan, `↑` propulsa, Espacio dispara; la página no hace scroll con esas teclas durante la partida.
- [ ] Destruir un asteroide grande, mediano o pequeño suma 20, 50 o 100 en el HUD.
- [ ] Un asteroide grande o mediano se parte en dos del tamaño inferior.
- [ ] El power-up 3x aparece como máximo una vez por nivel; al recogerlo se disparan 3 balas durante 5 s y se ve el contador.
- [ ] Al chocar, el HUD resta una vida; la nave reaparece a los 2 s parpadeando e invencible.
- [ ] Al limpiar el campo, el HUD sube de nivel y aparecen `3 + nivel` asteroides.ñ
- [ ] Al perder la tercera vida o pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios); "GUARDAR PUNTUACIÓN" muestra `PUNTUACIÓN GUARDADA_` sin persistir nada.
- [ ] "JUGAR DE NUEVO" empieza con 0 puntos, 3 vidas, nivel 1.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder el foco congelan el juego y muestran "EN PAUSA"; al reanudar no hay salto de posiciones.
- [ ] Tras pulsar PAUSA y REANUDAR con el ratón, Espacio dispara y no vuelve a pausar.
- [ ] El canvas mantiene 4:3 sin desbordar el CRT en anchos de 1440 px y 375 px.
- [ ] En emulación táctil aparece "REQUIERE TECLADO".
- [ ] Salir de la página y volver no duplica el bucle ni los listeners (la velocidad del juego no cambia).
- [ ] El canvas no dibuja puntuación, vidas, nivel ni GAME OVER.
- [ ] ROCAS y los otros 7 juegos se comportan igual que antes.
- [ ] La biblioteca muestra 9 tarjetas, el chip `SHOOTER` deja 3 y el Salón tiene 9 pestañas (sustituye las cifras 8 y 2 de SPEC 01/02).
- [ ] `/juegos/asteroides` muestra título, descripción y leaderboard mock; la tarjeta usa `cover-asteroides`.

## Decisions

- **Yes:** juego nuevo con id `asteroides`, aunque ROCAS sea parecido. **No:** sustituir la arena de ROCAS.
- **Yes:** id en minúsculas, como el resto de slugs del catálogo.
- **Yes:** HUD y modal de React como única interfaz. **No:** HUD del canvas, ni ambos a la vez.
- **Yes:** puntuación mock. **No:** `localStorage` ni tabla Supabase; el guardado real exige esquema, RLS y anti-trampas en su propio spec.
- **Yes:** aspecto original escalado. **No:** recoloreado neón.
- **Yes:** solo teclado con aviso en táctil. Los controles táctiles van aparte.
- **Yes:** pausa con `P` / `Esc` y automática.
- **Yes:** pantalla "PULSA ESPACIO" antes de la primera partida. "JUGAR DE NUEVO" arranca directo, el jugador ya está al teclado.
- **Yes:** motor TS en `lib/games/`, sin React. **No:** toda la lógica en un componente; **No:** iframe con el JS en `public/`.
- **Yes:** `lib/games/` convive con `lib/games.ts` (catálogo); `@/lib/games` sigue resolviendo al fichero.
- **No:** abstracción común de "motor de juego". Se extrae cuando exista el segundo juego.

## Risks

| Riesgo                                              | Mitigación                                                            |
| --------------------------------------------------- | ---------------------------------------------------------------------- |
| Strict Mode monta dos veces y deja dos bucles       | `destroy()` completo; criterio de salir y volver.                    |
| Re-render de React en cada frame                    | `onStats` solo cuando cambia un valor.                               |
| Espacio activa el botón con foco (PAUSA/FIN)       | `preventDefault` y quitar el foco; criterio específico.             |
| Los estilos actuales del CRT no dan proporción 4:3 | Clase propia para el canvas, sin alterar la arena de los otros juegos. |

## What is **not** in this spec

- Guardado de puntuaciones ni ranking real.
- Controles táctiles, gamepad, sonido.
- Mecánicas nuevas o rediseño visual del juego.
- Otros juegos.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
