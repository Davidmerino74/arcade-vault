---
name: medicion-trampas
description: Trampas al medir con el Playwright MCP en este equipo (zoom 67%, emulación CDP pegada, picos de frames falsos, clic interceptado)
metadata:
  type: reference
---

- El navegador del MCP tiene zoom 67% (dpr 0.667): `setViewportSize(1440,900)` da `innerWidth` 2160x1350. Comprobar `innerWidth` antes de etiquetar "escritorio".
- Fórmula que da CSS reales: escritorio con override CDP 960x600 dsf 1.5 (= 1440x900, dpr 1). `Input.dispatchTouchEvent` va escalado: enviar coords CSS x1.5, o los toques caen en otro sitio y la partida no empieza (puntuación 0 = medición inválida).
- Si un script falla con emulación CDP activa, queda pegada y `setViewportSize` no hace nada: `browser_close` antes de repetir.
- Con emulación móvil, `locator.click()` puede fallar ("intercepts pointer events") sin solape real: usar `dispatchEvent("click")`.
- El zoom no afecta a la emulación con `mobile: true`: usar 375x667 / 667x375 directos con dsf 2 (los toques siguen x1.5).
- `page.screenshot` deshace la emulación CDP (saltos falsos de rects y CLS): capturar con `Page.captureScreenshot` por CDP.
- Los primeros pases tras abrir el navegador o tras HMR dan frames de 100-500 ms en cualquier skin (ruido): repetir antes de culpar al motor.
- Ventana del MCP oculta: rAF baja a 1 FPS (max 1017 ms). Usar `page.bringToFront()` y `Emulation.setFocusEmulationEnabled`.
- Sesiones largas del navegador hunden las cifras x4 (35-45 FPS que vuelven a 60 tras `browser_close`). Comparar A/B en sesiones frescas, no dar por buena una sola tanda.
- Para un "antes" no sobrescribir el fuente con `git show HEAD:`: una interrupción deja el arreglo perdido en disco.
