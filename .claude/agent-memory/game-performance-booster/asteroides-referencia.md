---
name: asteroides-referencia
description: Cifras de referencia de rendimiento de asteroides (dev, headless, 2026-12-17)
metadata:
  type: project
---

Tras los arreglos, 7 s de juego por caso: 60 FPS sin throttling en los 3 skins y 3 viewports, ningún frame > 50 ms; con CPU x4, 56-60 FPS. El neón con `shadowBlur` pasa los umbrales en nivel 1.

**Why:** evita reescribir el brillo neón (cambiaría el aspecto) sin necesidad.

**How to apply:** solo revisar el brillo si niveles altos (más asteroides, no medidos) bajan de 50 FPS. Ver [[medicion-trampas]] y [[hud-desplazamientos]].
