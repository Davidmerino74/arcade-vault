---
name: tetris-referencia
description: Cifras de referencia de rendimiento de tetris (dev, MCP, 2026-12-17) y margen con CPU x4
metadata:
  type: project
---

Dos pases de 7 s jugando: sin throttling 59-60 FPS en los 3 viewports; CPU x4 50,6-56 FPS; 0 px de desplazamiento; CLS residual 0,0003 (etiqueta REANUDAR).

**Why:** cumple umbrales, por eso no se añadió flag `dirty` (el motor redibuja cada frame).

**How to apply:** si x4 baja de 50, aplicar `dirty` (redibujar también en cambio de `touchInput` y `contextrestored`). Ver [[medicion-trampas]] y [[hud-desplazamientos]].
