# SPEC 11 — Controles táctiles y juego en móvil

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 08, SPEC 09
> **Date:** 2026-12-16
> **Objective:** Hacer jugables ASTEROIDES, TETRIS, ARKANOID y SNAKE en pantallas táctiles, en vertical y horizontal, con botones en pantalla y sin cambiar la experiencia de escritorio.

## Por qué existe este spec

Los cuatro motores solo escuchan teclado y en táctil muestran "REQUIERE TECLADO". SPEC 05–09 dejaron los controles táctiles fuera de alcance. Esta spec los añade como parte del contrato de juego, de modo que los juegos futuros también los traigan.

## Scope

**In:**

- Botones en pantalla para los 4 juegos, visibles solo con `@media (hover: none) and (pointer: coarse)`.
- Controles por juego:
  | Juego      | Cruceta / dirección   | Acciones                                    | Extra                             |
  | ---------- | ---------------------- | ------------------------------------------- | --------------------------------- |
  | asteroides | ◀ ▶ (girar)          | ▲ (empuje, `ArrowUp`), FUEGO (`Space`) | multitáctil                      |
  | tetris     | ◀ ▶ ▼ (repetición) | GIRAR (`ArrowUp`), CAÍDA (`Space`)     | —                                |
  | arkanoid   | ◀ ▶                  | —                                          | arrastrar el dedo sobre el canvas |
  | snake      | ◀ ▲ ▼ ▶            | —                                          | —                                |
- Inicio táctil: en estado `ready`, tocar el canvas o el overlay equivale a `Space`. En táctil el canvas dibuja "TOCA PARA EMPEZAR" y omite las líneas de ayuda de teclado.
- Contrato: `GameHandle.press/release` y `GameEntry.touch` obligatorios.
- Vertical: HUD compacto, canvas 4:3 y controles debajo. Horizontal: canvas centrado limitado por alto, controles a los lados.
- Pantalla de juego sin scroll en 375×667 y 667×375: HUD, CRT y modal compactos; nav y `crt-bottom` se ocultan si el alto no alcanza.
- Modal "FIN DEL JUEGO" usable con el teclado virtual abierto (nombre y "GUARDAR PUNTUACIÓN" alcanzables).
- Sin zoom por doble toque, selección, menú de pulsación larga ni scroll sobre canvas y controles.
- Eliminar los avisos "REQUIERE TECLADO" y sus estilos.
- Actualizar `.claude/skills/add-game/` (`SKILL.md`, `patron.md`, `template.md`), `.claude/agents/game-jam.md` y `CLAUDE.md` para exigir controles táctiles en juegos nuevos.

**Out of scope:**

- MENSAJERO NEÓN (SPEC 10, sin implementar).
- Revisión móvil del resto del portal (home, biblioteca, salón, acerca, auth).
- Gestos tipo swipe, gamepad, vibración, pantalla completa, PWA.
- Toggle manual de controles y remapeo de botones.
- Juegos con arena simulada.
- Cambios en BD, puntuación o reglas de juego.
- Tests automatizados.

## Data model

Sin BD ni persistencia nuevas. Tipos en `lib/games/registry.ts`:

```ts
export type TouchButton = {
  code: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" | "Space";
  label: string; // texto visible: "◀", "FUEGO"
  ariaLabel: string;
  zone: "pad" | "action"; // pad = izquierda, action = derecha
  repeat?: boolean; // repite mientras se mantiene (solo tetris ◀ ▶ ▼)
};

export type GameHandle = {
  // ...métodos actuales
  press(code: TouchButton["code"], repeat?: boolean): void;
  release(code: TouchButton["code"]): void;
};

export type GameEntry = {
  // ...campos actuales
  touch: readonly TouchButton[];
};
```

Componente nuevo `components/games/touch-controls.tsx` (client): recibe `buttons`, `gameRef` y `status`.

Convenciones:

- `press`/`release` y los listeners de teclado comparten la misma lógica en cada motor; `preventDefault` se queda en el listener DOM. No se despachan `KeyboardEvent` sintéticos.
- Botones con Pointer Events y `setPointerCapture`; `release` en `pointerup`, `pointercancel`, `lostpointercapture` y al desmontar.
- Repetición: primera a los 170 ms, después cada 50 ms, con `repeat = true`.
- Objetivos táctiles de 56×56 px mínimo, separados al menos 8 px.
- Los motores eligen el texto de inicio con `matchMedia("(hover: none) and (pointer: coarse)")`.
- Arkanoid sustituye `mousemove` por `pointermove`/`pointerdown`; el ratón se comporta igual que hoy.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, CSS y `viewport`. La UI nueva (botones, layout móvil) usa el skill `frontend-design`.

1. **Contrato.** Añadir `press`/`release` en los 4 motores, extrayendo la lógica de `onKeyDown`/`onKeyUp`; tipos en `registry.ts` y `touch` por juego. Verificar: `npm run build`; teclado igual que antes en los 4.
2. **Controles.** `touch-controls.tsx` y su uso en `components/game-player.tsx`; estilos en `app/globals.css`. Verificar en emulación táctil: los 4 juegos se controlan; en escritorio no aparece nada.
3. **Inicio y textos.** Toque para empezar, textos táctiles en los motores y borrado de los avisos "REQUIERE TECLADO". Verificar: partida completa sin teclado.
4. **Arkanoid.** Arrastre con Pointer Events y `touch-action: none`. Verificar: la pala sigue al dedo y al ratón.
5. **Layout vertical.** HUD, CRT, selector de skin y modal compactos. Verificar: 375×667 sin scroll.
6. **Layout horizontal.** `@media (orientation: landscape)` con controles a los lados. Verificar: 667×375 sin scroll y canvas 4:3 completo.
7. **Gestos del navegador.** `touch-action`, `user-select`, `-webkit-touch-callout`, `contextmenu`. Verificar: mantener y pulsar rápido no hace zoom, selección ni scroll.
8. **Patrón.** Actualizar skills, agente y `CLAUDE.md`.
9. **Limpieza y prueba real.** `npm run lint`, `npm run build`; prueba en teléfono real por red local (`allowedDevOrigins` en `next.config.ts`).

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] En escritorio (ratón + teclado) no aparecen botones táctiles y los 4 juegos se controlan igual que antes.
- [ ] En emulación táctil cada juego muestra exactamente los botones de la tabla.
- [ ] Partida completa (empezar, jugar, game over, guardar puntuación, "JUGAR DE NUEVO") sin teclado físico en los 4 juegos; salvo escribir el nombre con el teclado virtual.
- [ ] La puntuación guardada desde móvil aparece en `/salon`.
- [ ] "REQUIERE TECLADO" no aparece en ningún juego con motor real.
- [ ] En `ready` se lee "TOCA PARA EMPEZAR" en táctil y "PULSA ESPACIO" en escritorio.
- [ ] Asteroides: girar, empujar y disparar a la vez funciona.
- [ ] Tetris: mantener ◀, ▶ o ▼ repite; GIRAR y CAÍDA actúan una vez por toque.
- [ ] Arkanoid: la pala sigue al dedo al arrastrar y responde a ◀ ▶.
- [ ] Snake: dos toques rápidos aplican dos giros en pasos consecutivos.
- [ ] Ningún botón queda "pegado" al deslizar el dedo fuera, pausar, cambiar de pestaña o girar el dispositivo.
- [ ] A 375×667 y 667×375 la pantalla de juego no hace scroll y se ven enteros HUD, canvas y controles, en los 4 juegos.
- [ ] Girar el dispositivo a mitad de partida no reinicia el juego ni pierde la puntuación.
- [ ] Con teclado virtual abierto se alcanzan el campo de nombre y "GUARDAR PUNTUACIÓN".
- [ ] El selector de skins sigue funcionando en móvil.
- [ ] Pulsación larga y doble toque sobre canvas y botones no hacen zoom, selección ni menú contextual.
- [ ] Prueba en al menos un teléfono real superada en los 4 juegos.
- [ ] `add-game` y `game-jam` ya no indican "REQUIERE TECLADO" y exigen `touch`, `press` y `release`.

## Decisions

- **Yes:** botones en pantalla. **No:** gestos por juego ni híbrido (menos predecibles, más difíciles de verificar).
- **Yes:** excepción de arrastre en Arkanoid. **No:** solo botones (pala analógica torpe).
- **Yes:** detección por puntero táctil. **No:** por ancho ni toggle manual.
- **Yes:** vertical y horizontal. **No:** forzar orientación.
- **Yes:** `press`/`release` en `GameHandle`. **No:** `KeyboardEvent` sintéticos sobre `window` (frágil y oculto al tipado).
- **Yes:** `touch` obligatorio, para que TypeScript lo exija a juegos nuevos.
- **Yes:** MENSAJERO NEÓN fuera; al implementar SPEC 10 después, debe cumplir este contrato y sustituye su aviso "REQUIERE TECLADO".
- **Yes:** resto del portal en spec aparte.

## Risks

| Riesgo                                                    | Mitigación                                                       |
| --------------------------------------------------------- | ----------------------------------------------------------------- |
| Botón pegado por `pointercancel` o pérdida de captura | `release` en todos los finales de puntero y al desmontar        |
| 667×375 deja el canvas demasiado pequeño                | Ocultar nav y `crt-bottom`, HUD en una línea, `dvh`          |
| Barra del navegador cambia el alto visible                | Usar `dvh`, no `vh`                                           |
| Refactor de input rompe el teclado                        | Lógica única compartida; criterio de escritorio en los 4 juegos |
| Repetición de tetris sigue activa tras pausa o game over | Cancelar temporizadores cuando `status !== "playing"`           |
| Portátil táctil con ratón no muestra botones           | Asumido: tiene teclado                                            |
| Teléfono real no carga en dev por origen distinto        | `allowedDevOrigins` con la IP local de la máquina              |

## What is **not** in this spec

- Responsive del resto del portal.
- Swipe, gamepad, vibración, pantalla completa, PWA.
- Controles de MENSAJERO NEÓN y de juegos simulados.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
