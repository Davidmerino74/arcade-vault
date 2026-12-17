---
name: hud-desplazamientos
description: Causa recurrente de desplazamientos en el HUD de juego (compartido por los 5 juegos) y arreglo aplicado el 2026-12-17
metadata:
  type: project
---

Textos de ancho variable en `.player-hud` movían elementos en todos los juegos: PAUSA/REANUDAR (botones; 35 px en horizontal), vidas al perderlas (NIVEL saltaba 37 px), puntuación y nombre.

Arreglo que funcionó: componente `Reserve` en `components/game-player.tsx` + `.hud-reserve` en `app/globals.css` (valor y plantilla invisible apilados en la misma celda).

**Why:** el ancho reservado no depende de la fuente ni del padding de cada viewport.

**How to apply:** cualquier cifra o etiqueta nueva del HUD usa `Reserve`. El residuo de CLS ~0.0003 con `hadRecentInput` es la etiqueta REANUDAR recentrándose dentro del botón; no es un desplazamiento.
