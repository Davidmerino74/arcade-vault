# SPEC 13 — Juego Ajolote

> **Estado:** Implementado
> **Depende de:** SPEC 06, SPEC 09, SPEC 11, SPEC 12
> **Fecha:** 2026-12-17
> **Objetivo:** Añadir el juego original AJOLOTE (id `ajolote`), jugable en `/juegos/ajolote/jugar`, donde un ajolote cruza una calzada y un canal nocturnos hasta sus refugios, con HUD, controles táctiles y leaderboard real.

Base: `specs/game-jam/frogger/01-frogger-core.md`, adaptada a juego original (nombre, personaje, arte y niveles propios) y al patrón del repo (`.claude/skills/add-game/patron.md`).

## Scope

**In:**

- Fila `ajolote` en `games` por migración (`playable = true`, `position = 12`), portada `cover-ajolote` en `app/globals.css`.
- Motor `lib/games/ajolote.ts` (sin React) y niveles en `lib/games/ajolote-levels.ts`.
- Componente `components/games/ajolote-canvas.tsx` y entrada en `GAME_REGISTRY` (`hud: { lives: true, lines: false }`, `initial: { score: 0, lives: 3, level: 1 }`).
- Rejilla 16×12 de celdas de 40 px (canvas lógico 640×480, 4:3). Filas, de arriba abajo:
  - 0: orilla con 4 refugios (chinampas), de 2 columnas cada uno.
  - 1–4: canal (4 carriles) con trajineras (2–4 celdas) y lirios (2–3 celdas).
  - 5: camellón seguro.
  - 6–10: calzada (5 carriles) con triciclos (1 celda), combis (2) y camiones (3).
  - 11: inicio.
- 4 niveles diseñados a mano; a partir del 5.º se repiten en ciclo. Velocidades en celdas/segundo, ×1,15 por nivel.
- Movimiento por saltos de 1 celda en 4 direcciones, animación de 120 ms; sin salir por los lados al saltar. Cola de 1 salto pendiente.
- Los lirios se hunden en ciclo (3 s a flote, 1,5 s hundidos) y parpadean 0,6 s antes.
- Muerte: atropello, caer al agua, hundirse el lirio bajo el ajolote, ser arrastrado fuera del tablero, saltar a la orilla fuera de un refugio libre o agotar el tiempo.
- 3 vidas. Tiempo por intento: `max(8, 15 − (nivel − 1))` s, con barra dibujada en el canvas.
- Puntos: +10 por cada fila nueva alcanzada en el intento de la ronda; +50 y `10 × segundos restantes` por refugio; +200 por ronda (4 refugios llenos). Tope 999999.
- Controles: flechas y WASD; `P`/`Esc` pausa. Inicio con "PULSA ESPACIO".
- Táctil: cruceta de 4 direcciones en el gamepad; "TOCA PARA EMPEZAR" con `TOUCH_QUERY`. Sin scroll en 375×667 y 667×375.
- HUD, pausa, modal y guardado: los de `components/game-player.tsx` y `submitScore`. Pestaña en `/salon`.

**Fuera de alcance:** sprites bitmap, sonido, power-ups, partículas, auth, anti-trampas, realtime, cambios en RANARIA y demás juegos. Skins: las añade `skin-designer` después.

## Data model

```sql
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('ajolote', 'AJOLOTE', 'Cruza la calzada y el canal hasta tu refugio.',
   'Guía a un ajolote entre triciclos, combis y camiones, salta sobre trajineras y lirios, y llena los cuatro refugios antes de que se acabe el tiempo.',
   'ARCADE', 'cover-ajolote', 'magenta', 0, '0', 12, true);
```

Contrato: `createAjolote(canvas, callbacks): GameHandle`; `GameStats` = `{ score, lives, level }`. El canvas no dibuja puntuación, vidas, nivel ni GAME OVER.

## Plan de implementación

1. **Migración** `supabase/migrations/<timestamp>_ajolote_game.sql`; `npm run db:push`, `npm run db:types`.
2. **Portada** `cover-ajolote` (skill `frontend-design`).
3. **Niveles** `lib/games/ajolote-levels.ts`.
4. **Motor** `lib/games/ajolote.ts`: bucle, carriles, saltos, colisiones, rondas, dibujo, teclado, `press`/`release`, pausa automática.
5. **Componente, registro y táctil.**
6. **Leaderboard y cierre:** verificar Salón y guardado; `npm run lint`, `npm run build`.

Antes de programar: leer las guías pertinentes en `node_modules/next/dist/docs/`.

## Criterios de aceptación

- [ ] `npm run lint` y `npm run build` sin errores.
- [ ] `ajolote` existe en `games` con `playable = true`; aparece en la biblioteca.
- [ ] `/juegos/ajolote/jugar` muestra la pantalla de inicio; nada se mueve antes de empezar.
- [ ] Cada pulsación mueve exactamente una celda; la página no hace scroll.
- [ ] Cada causa de muerte resta una vida y devuelve al inicio; sin vidas se abre el modal.
- [ ] Trajineras y lirios arrastran al ajolote; los lirios avisan antes de hundirse.
- [ ] Llenar 4 refugios sube de nivel, acelera y acorta el tiempo.
- [ ] Puntuación del HUD igual a la del modal; guardada aparece en `/salon`.
- [ ] PAUSA, `P`, `Esc`, cambio de pestaña y pérdida de foco congelan el juego.
- [ ] En táctil se juega solo con el gamepad; sin scroll en 375×667 y 667×375.
- [ ] Los demás juegos se comportan igual.
