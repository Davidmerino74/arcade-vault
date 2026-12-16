# SPEC 12 — Apariencia de gamepad para los controles táctiles

> **Status:** Implementado
> **Depends on:** SPEC 11
> **Date:** 2026-12-16
> **Objective:** Dar a los controles táctiles de los 4 juegos el aspecto del gamepad neón de `references/gamepad-assets`, sin cambiar lo que hace cada juego ni la vista de escritorio.

## Por qué existe este spec

Los controles de SPEC 11 son botones sueltos (flechas y textos). La referencia (`gamepad.html`, `gamepad-neon.png`) define un gamepad con carcasa, cruceta y botones A/B. `app/globals.css` ya contiene esos estilos (`.gp`, `.gp-body`, `.gp-dpad`, `.dp`, `.dp-hub`, `.ab`) sin que ningún componente los use.

## Scope

**In:**

- Gamepad igual a la referencia: carcasa, cruceta de 4 direcciones con gema central pulsante y botones redondos B (cian, izquierda) y A (magenta, derecha).
- Visible solo con `@media (hover: none) and (pointer: coarse)`.
- El mismo gamepad completo en los 4 juegos; las direcciones y botones sin uso se ven atenuados y no responden.
- Rótulo pequeño bajo cada botón A/B en uso.

| Juego      | Cruceta activa | B (cian)             | A (magenta)         |
| ---------- | -------------- | -------------------- | ------------------- |
| asteroides | ◀ ▶          | EMPUJE (`ArrowUp`) | FUEGO (`Space`)   |
| tetris     | ◀ ▶ ▼       | CAÍDA (`Space`)   | GIRAR (`ArrowUp`) |
| arkanoid   | ◀ ▶          | apagado              | apagado             |
| snake      | ◀ ▲ ▼ ▶    | apagado              | apagado             |

- Vertical: carcasa única bajo el canvas, cruceta a la izquierda y A/B a la derecha.
- Horizontal: carcasa partida en dos mitades a los lados del canvas; cruceta a la izquierda, B y A en columna a la derecha.
- Estado pulsado de la referencia (hundido y brillo; anillo discontinuo en A/B).
- Aspecto neón fijo, sea cual sea la skin del juego.
- Actualizar `.claude/skills/add-game/` (`patron.md`, `template.md`), `.claude/agents/mobile-porter.md` y `CLAUDE.md`.

**Out of scope:**

- Gamepad visible en escritorio o iluminado con el teclado.
- Teclas WASD, Z/X y J/K de la referencia.
- Fondo de página (`.page`) y fuentes de `gamepad.html`.
- Variantes de color por skin.
- Borrar los estilos sin uso de la plantilla (`.gp-top`, `.gp-pill`, `.gp-legend`, `.gp-vapor`, `.gp-cabinet`).
- Cambios en motores, puntuación, reglas, repetición o arrastre de Arkanoid.
- Tests automatizados.

## Data model

Sin BD ni persistencia nuevas. `TouchButton` en `lib/games/registry.ts` pasa a ser una unión por zona:

```ts
type TouchCommon = { ariaLabel: string; repeat?: boolean };

export type TouchButton = TouchCommon &
  (
    | {
        zone: "pad";
        code: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";
      }
    | {
        zone: "action";
        slot: "a" | "b";
        label: string; // rótulo bajo el botón
        code: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" | "Space";
      }
  );
```

- `touch` sigue listando solo los botones **en uso**; `touch-controls.tsx` dibuja siempre las 4 direcciones y B/A, y deshabilita los que no estén en la lista.
- Los botones de `pad` no llevan `label`: la flecha es un SVG.
- `GameHandle.press/release` no cambia.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components y CSS, y usar el skill `frontend-design`.

1. **Contrato y marcado.** Nuevo tipo y `slot` en `registry.ts`; `touch-controls.tsx` renderiza el marcado de la referencia con las clases `.gp`, `.dp`, `.dp-hub` y `.ab`, con `disabled` en lo no usado y la clase `on` al pulsar. La lógica de puntero, repetición y liberación queda igual. Verificar: `npm run build`; los 4 juegos se controlan en emulación táctil.
2. **Estilos.** En `app/globals.css`: ajustar los estilos `.gp*`/`.dp*`/`.ab*` a la referencia, añadir estado deshabilitado, rótulos, área pulsable, anular `:hover` en táctil y borrar `.touch-btn`, `.touch-pad` y `.touch-action` antiguos. Verificar: aspecto igual a `gamepad-neon.png`; en escritorio no aparece.
3. **Vertical.** Recalcular el ancho de `.crt-screen` para el nuevo alto de los controles. Verificar: 375×667 sin scroll.
4. **Horizontal.** Carcasa partida en dos en la rejilla `pad crt action`. Verificar: 667×375 sin scroll y canvas 4:3 completo.
5. **Documentación.** Skills, agente y `CLAUDE.md` con `slot` y el gamepad completo.
6. **Cierre.** `npm run lint`, `npm run build`, revisión con `@mobile-porter` y prueba en teléfono real.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] En escritorio no se ve ninguna parte del gamepad y el teclado funciona igual.
- [ ] En táctil los 4 juegos muestran carcasa, 4 direcciones, gema central, B y A, como `gamepad-neon.png`.
- [ ] Están activos exactamente los botones de la tabla, con su rótulo en A/B; el resto está atenuado y no reacciona al tocarlo.
- [ ] Cada tecla de la cruceta tiene área pulsable ≥ 56×56 px (tecla visible ≈ 50 px); A y B miden ≥ 64 px; las áreas no se solapan.
- [ ] Al pulsar, el botón se hunde y brilla; al soltar, vuelve sin quedarse encendido por `:hover`.
- [ ] Asteroides: girar, empujar y disparar a la vez funciona.
- [ ] Tetris: mantener ◀, ▶ o ▼ repite; GIRAR y CAÍDA actúan una vez por toque.
- [ ] Ningún botón queda pegado al deslizar el dedo fuera, pausar, cambiar de pestaña o girar el dispositivo.
- [ ] A 375×667 y 667×375 no hay scroll y se ven enteros HUD, canvas, gamepad y selector de skins.
- [ ] A 375×667 el canvas mide al menos 280 px de ancho.
- [ ] Cambiar de skin no altera el gamepad.
- [ ] Prueba en al menos un teléfono real superada en los 4 juegos.

## Decisions

- **Yes:** solo táctil. **No:** gamepad en escritorio (no aporta control).
- **Yes:** cruz y A/B completos con lo no usado atenuado. **No:** solo botones en uso ni duplicar acciones.
- **Yes:** A/B con rótulo debajo. **No:** letras sin rótulo ni texto dentro del botón.
- **Yes:** aspecto de la referencia con área táctil de 56 px. **No:** 56 px visibles ni 46 px exactos. Sustituye la separación de 8 px de SPEC 11 en la cruceta.
- **Yes:** carcasa partida en horizontal. **No:** horizontal sin carcasa.
- **Yes:** neón fijo. **No:** seguir la skin.
- **Yes:** reutilizar los estilos `.gp*` existentes. **No:** copiar el `<style>` de la referencia (duplicaría reglas).

## Risks

| Riesgo                                                           | Mitigación                                               |
| ---------------------------------------------------------------- | --------------------------------------------------------- |
| El gamepad es más alto que los botones actuales y reduce canvas | Padding compacto en la carcasa; criterio de ancho mínimo |
| `.gp` pisa el `display: none` de escritorio                  | Criterio de escritorio; orden y especificidad del CSS     |
| `:hover` persistente en táctil deja teclas encendidas         | Estilos `:hover` solo con `(hover: hover)`            |
| Botones atenuados parecen un fallo                               | Atenuado claro, sin rótulo y sin estado pulsado          |

## What is **not** in this spec

- Gamepad en escritorio y teclas alternativas.
- Skins del gamepad.
- Limpieza de estilos de la plantilla.

Cada uno de esos puntos, si se aborda, va en su propio spec.
