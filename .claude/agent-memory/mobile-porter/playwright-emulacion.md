---
name: playwright-emulacion-windows
description: Cómo emular móvil en este equipo; CDP falla en capturas y los taps salen escalados x1.5
metadata:
  type: feedback
---

El override CDP de `Emulation.setDeviceMetricsOverride` no sobrevive a `page.screenshot` (captura a 1440).
Usar `page.context().browser().newContext({viewport, hasTouch:true, isMobile:true, deviceScaleFactor:2})`.

El navegador corre con escala 150%:

- `touchscreen.tap` necesita coordenadas x1.4925 (calibrar con un tap y leer `clientX`); si no, el tap cae en el gamepad y parece un solape falso.
- Escritorio 1440x900 se obtiene con viewport 960x600 en el contexto nuevo.

**Why:** falso positivo de "gamepad intercepta el selector de skins".
**How to apply:** antes de dar por bueno un solape, comprobar con `elementFromPoint`.
