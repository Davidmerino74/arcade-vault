---
name: layout-juego-movil
description: Restricciones del layout táctil de juego (objetivos 44px, clip-path de .btn, texto en canvas)
metadata:
  type: project
---

- `.btn` usa `clip-path`: un pseudo-elemento no amplía el área pulsable; hay que dar `min-height` y quitar relleno al HUD.
- En 375x667 y 667x375 no sobra alto: cualquier píxel añadido debe compensarse (canvas >= 280px en vertical, SPEC 12).
- El canvas 640x480 se ve a ~0.45 en vertical: texto táctil del motor >= 28px lógicos.

**Why:** objetivos < 44px y ayuda de 7px detectados al revisar AJOLOTE (2026-12-17).
**How to apply:** al tocar HUD/modal o al revisar juegos nuevos.
