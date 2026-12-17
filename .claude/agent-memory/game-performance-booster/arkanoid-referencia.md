---
name: arkanoid-referencia
description: Cifras de referencia de arkanoid (dev, MCP, 2026-12-17), capa cacheada y límite con CPU x4
metadata:
  type: project
---

Sin throttling: 59-60 FPS en 3 skins x 3 viewports. Escena estática con CPU x4 (horizontal): clasico 46 -> 58, neon 54 -> 58 al cachear fondo y bloques en un canvas aparte.

Jugando con CPU x4: 40-56 FPS y frames de 100-280 ms. Los long-animation-frame señalan `performWorkUntilDeadline` (scheduler de React) y el `onKeyDown` del primer Espacio (cambio de estado React), no `loop`.

**Why:** medido en `dev`; no se ha comprobado en build de producción.

**How to apply:** no optimizar más el canvas por x4 sin medir antes en producción. La capa sirve a otros juegos con muchos elementos estáticos. Ver [[medicion-trampas]].
