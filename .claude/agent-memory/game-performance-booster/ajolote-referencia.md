---
name: ajolote-referencia
description: Cifras de referencia de ajolote (dev, MCP, 2026-12-17), sprites para el brillo neón y lo que quedó sin verificar
metadata:
  type: project
---

Arreglo: con `palette.glow`, refugios, trajineras, vehículos y ajolote se pintan una vez en sprites (`cached`); ondas y marcas viales en un trazado cada una.

Sin throttling, neón: antes 43-50 FPS (1440x900 43, 375x667 49-50, 667x375 48), después 59-60. clasico y retro ya daban 58-60.

CPU x4 después (pase con foco forzado): 53-59 FPS salvo horizontal retro 42 (un solo pase). No hay "antes" comparable: los pases x4 oscilan entre 35 y 60 con el mismo código.

Capa de fondo cacheada + `alpha: false`: probada, sin mejora demostrable; descartada.

Sin verificar (el usuario paró la prueba): aspecto de los sprites neón en captura, layout-shift/rects del HUD (incluido 0 vidas), `npm run build`.

**How to apply:** no repetir la tanda x4 salvo que se pida; completar solo lo sin verificar. Ver [[medicion-trampas]].
