---
name: snake-referencia
description: Cifras de referencia de snake (dev, MCP, 2026-12-17) y caída por toques en el gamepad compartido con CPU x4
metadata:
  type: project
---

Con repintado bajo demanda (`dirty`, ~7 repintados/s): sin throttling 59-60 FPS en 3 skins x 3 viewports; x4 escritorio 58-59; x4 móvil con teclas 57-58. Antes (60 repintados/s): x4 móvil con toques 31-41 FPS; después 41-52.

El resto no es del canvas: toques CDP sobre el gamepad con x4 bajan a ~40 FPS incluso con el juego quieto en "ready"; sin sombras ni transiciones en `.touch-controls` suben a ~53.

**Why:** evita seguir optimizando el motor de un juego cuando el coste es del gamepad compartido (o del propio toque inyectado por CDP; sin probar en teléfono).

**How to apply:** para juzgar un canvas en móvil x4, medir también con `keydown` en página, sin toques. Cambiar el CSS del gamepad altera su aspecto: proponerlo, no aplicarlo sin permiso. Ver [[medicion-trampas]].
