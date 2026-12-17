---
name: skins-contrato
description: Contrato de skins vigente y decisiones de paleta (creado con asteroides, 2026-12-16)
metadata:
  type: project
---

Infra creada con asteroides; reutilizar en los demás juegos.

- Tipos en `lib/games/skins.ts`; paletas en `lib/games/<juego>-skins.ts` (`Record<SkinId, ...>`).
- `setSkin?` opcional en `GameHandle` y también en el tipo `<Juego>Game` del motor. **Why:** si es obligatorio en el motor, falla el type-check de `registry.ts`.
- Flag `skins: true` en `GAME_REGISTRY`; el reproductor ya aplica y muestra el selector (`components/games/skin-picker.tsx`, `use-skin.ts`). El canvas no cambia.
- Paletas: neon = tokens del portal sobre `#05050c`, glow con shadowBlur escalado (sin glow en partículas, por coste). retro = fósforo verde + ámbar (`#0b1006 #7a9e45 #9bc53d #e0f8a0 #ffb000`), sin glow, esquinas miter, balas y partículas cuadradas.

- Snake: marco de muros solo en neon (magenta) y retro; sprites de fruta con variante cacheada (`tintSprite`): neon = original con contorno amarillo (uvas/berenjena no llegan a 3:1 solas), retro = duotono ámbar/claro.

- Arkanoid: clasico = spritesheet original (`art: null`); neon/retro por código. Retro diferencia bloques con tono + franja. Sprites clasico gris/rojo/magenta quedan < 3:1 sobre negro (media): no se rediseñó, pendiente de decisión del usuario.

- Ajolote: neon/retro = peligros macizos, apoyos huecos con contorno, silueta oscura en el jugador. retro 6 tonos (ámbar = peligro). clasico sin tocar: ajolote sobre trajinera (2.06) y lirio (1.46) < 3:1, pendiente de decisión del usuario.
- Laberinto-puntos: paleta con `walls` por laberinto (clasico = `MAZES[i].wall`), `wallGlow` en px de bitmap sin escalar (clasico 8, igual que antes). `setSkin` vacía `mazeCache`. neon = tokens + brillo en jugador/centinelas; retro = centinelas todos ámbar (se distinguen por forma, ECO octogonal), jugador claro.
- El hook de lint pasa `let palette` a `const` si la reasignación (setSkin) aún no existe: añadir ambas en orden o revisar al final (el build falla).

**How to apply:** paletas aún sin revisión visual ni opinión del usuario.
