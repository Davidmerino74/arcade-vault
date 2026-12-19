# Plantilla de spec de juego

Sustituye `{{...}}`. Elimina el bloque "Generalización" si el modo es **solo añadir**. Idioma y estados: los de las specs existentes.

---

````markdown
# SPEC {{NN}} — Juego {{TÍTULO}}

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06{{, SPEC NN (generalización) si aplica}}
> **Date:** {{fecha de la sesión}}
> **Objective:** Añadir al catálogo el juego {{TÍTULO}} (id `{{id}}`), jugable en `/juegos/{{id}}/jugar`, {{portando `references/started-games/{{carpeta}}/` | creado desde cero}} con HUD, modal y leaderboard real en el Salón.

## Por qué existe este spec

{{2-4 líneas: qué hay hoy (arena simulada o JS vanilla en references), qué patrón se reutiliza (SPEC 05/06) y qué aporta este juego.}}

## Scope

**In:**

- Fila nueva en `games` por migración (`position = {{max+1}}`), portada `cover-{{id}}` en `app/globals.css`.
- Motor `lib/games/{{id}}.ts` sin React: canvas, bucle, teclado, callbacks.
- Gameplay {{idéntico al original | descrito}}: {{mecánicas con cifras reales: puntos, vidas, niveles, power-ups}}.
- Componente cliente `components/games/{{id}}-canvas.tsx`.
- HUD React ({{stats}}), modal "FIN DEL JUEGO", "JUGAR DE NUEVO".
- Pantalla inicial "PULSA ESPACIO" con controles; pausa (botón, `P`/`Esc`, automática).
- Canvas lógico {{W}}×{{H}} escalado al CRT, HiDPI; controles táctiles en el gamepad (`touch` con `slot` A/B, `press`/`release`) y "TOCA PARA EMPEZAR".
- Guardado real de puntuaciones (`submitScore`) y top 10 en la pestaña {{TÍTULO}} del Salón.

**Out of scope:**

- {{Auth, `user_id`, anti-trampas, rate limit, moderación}}
- {{Sonido | gestos swipe | gamepad}}
- {{Mecánicas nuevas, recolorear con tokens neón}}
- `best`/`plays` calculados; leaderboard en detalle y home.
- Los demás juegos con arena simulada.
- Tests automatizados.

## Data model

```sql
-- supabase/migrations/<timestamp>_{{id}}.sql
insert into public.games (id, title, short, long, cat, cover, color, best, plays, position{{, playable}})
values ('{{id}}', '{{TÍTULO}}', '{{short}}', '{{long}}', '{{cat}}', 'cover-{{id}}', '{{color}}', 0, '0', {{N}}{{, true}});
```
````

```ts
// lib/games/{{id}}.ts
export type {{X}}Status = "ready" | "playing" | "paused" | "over";
export type {{X}}Stats = { score: number; lives: number; level: number /* {{ajustar}} */ };
export type {{X}}Callbacks = {
  onStats: (stats: {{X}}Stats) => void;   // solo cuando cambia algún valor
  onStatus: (status: {{X}}Status) => void; // en cada transición
};
export type {{X}}Game = {
  pause(): void; resume(): void; end(): void; restart(): void; destroy(): void;
  press(code: TouchButton["code"], repeat?: boolean): void;
  release(code: TouchButton["code"]): void;
};
export function create{{X}}(canvas: HTMLCanvasElement, callbacks: {{X}}Callbacks): {{X}}Game;
```

Convenciones: estado en la instancia; estados internos no salen; el canvas no dibuja HUD ni GAME OVER; {{rango de score ≤ 999999}}.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Client Components, `cacheComponents`, `"use cache"`, `revalidateTag` y Server Actions. La UI nueva usa el skill `frontend-design`.

{{Si generalización: pasos G1–G5 primero (ver bloque), cada uno verificando que Asteroides sigue igual.}}

1. **Migración.** Fila en `games` {{y política/columna}}, solo como fichero en `supabase/migrations/` (nunca `apply_migration` ni SQL directo por MCP). `npm run db:push`, `npm run db:types`. Verificar: `select count(*) from games` = {{N}}.
2. **Catálogo y portada.** Estilo `cover-{{id}}`. Verificar: aparece en biblioteca y `/juegos/{{id}}` carga.
3. **Motor.** Portar/crear `lib/games/{{id}}.ts` con el contrato. Verificar: `npm run build`.
4. **Componente.** `components/games/{{id}}-canvas.tsx` con `useEffectEvent`, `destroy()` al desmontar.
5. **Integración.** Registro/`game-player.tsx`: HUD con `onStats`, PAUSA/FIN/JUGAR DE NUEVO, `over` abre el modal.
6. **Teclado y pausa.** `P`/`Esc`; `preventDefault` solo en `ready`/`playing`; pausa automática; limpiar teclas.
7. **Escalado y táctil.** CSS 4:3, HiDPI; `touch` en el registro (cruceta y A/B), `press`/`release` en el motor, textos táctiles. Verificar: partida completa sin teclado.
8. **Leaderboard.** `submitScore` acepta `{{id}}`; pestaña del Salón con `getTopScores("{{id}}", 10)` en `<Suspense>`.
9. **Limpieza.** `npm run lint`, `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` sin errores.
- [ ] `/juegos/{{id}}/jugar` muestra "PULSA ESPACIO" con controles; nada se mueve hasta pulsarlo.
- [ ] {{Controles: tecla → acción; la página no hace scroll durante la partida.}}
- [ ] {{Criterios de gameplay con cifras reales: puntos, vidas, niveles, power-ups.}}
- [ ] Al perder todas las vidas o pulsar FIN se abre el modal con la puntuación igual a la del HUD.
- [ ] En el modal se puede escribir el nombre (incluidos espacios).
- [ ] Guardar con `ANA` muestra `PUNTUACIÓN GUARDADA_` y existe fila `player_name='ANA'` con el score del HUD.
- [ ] La puntuación aparece en la pestaña {{TÍTULO}} del Salón sin vaciar caché a mano; orden `score desc`, máx. 10, empate: la más antigua primero.
- [ ] Con `scores` vacía para el juego: "SIN PUNTUACIONES AÚN".
- [ ] Nombre vacío, >12 caracteres o con símbolos no se guarda y la UI lo indica.
- [ ] Con BD inaccesible el modal muestra error y permite reintentar.
- [ ] `insert` directo con la publishable key de score negativo, >999999 o `game_id` de juego no jugable es rechazado; `update`/`delete` rechazados.
- [ ] "JUGAR DE NUEVO" empieza con stats iniciales.
- [ ] PAUSA, `P`, `Esc`, cambiar de pestaña y perder foco congelan el juego ("EN PAUSA"); al reanudar no hay salto.
- [ ] Tras PAUSA/REANUDAR con ratón, Espacio no vuelve a pausar.
- [ ] Canvas 4:3 sin desbordar el CRT a 1440 px y 375 px; en emulación táctil, botones {{lista}}, "TOCA PARA EMPEZAR", partida completa sin teclado y sin scroll en 375×667 y 667×375.
- [ ] Salir y volver no duplica bucle ni listeners.
- [ ] El canvas no dibuja puntuación, vidas, nivel ni GAME OVER.
- [ ] Los demás juegos (incluido Asteroides{{ si no es este}}) se comportan igual que antes.
- [ ] La biblioteca muestra {{N}} tarjetas, el chip `{{CAT}}` deja {{M}} y el Salón tiene {{N}} pestañas.
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes/No:** {{juego nuevo con id propio, aspecto original, teclado + botones táctiles, HUD/modal React, anónimo con nombre libre, `"use cache"` + `revalidateTag`, insert vía Server Action… con justificación breve.}}

## Risks

| Riesgo                                                   | Mitigación                                       |
| -------------------------------------------------------- | ------------------------------------------------ |
| Strict Mode monta dos veces y deja dos bucles            | `destroy()` completo; criterio de salir y volver |
| Re-render en cada frame                                  | `onStats` solo al cambiar                        |
| Espacio activa el botón con foco                         | `preventDefault` y quitar foco                   |
| Puntuaciones falsas (sin anti-trampas)                   | CHECKs de rango/formato; asumido, spec futura    |
| {{Riesgos propios: assets, rendimiento, score > 999999}} | {{...}}                                          |

## What is **not** in this spec

{{Lista de lo diferido; cada punto va en su propia spec.}}
```

## Bloque "Generalización" (solo si quedan hardcodes de `asteroides`)

Añadir al *Scope*, *Data model* y *Implementation plan* (como pasos G1–G5, antes del juego nuevo), con criterio "Asteroides sigue funcionando igual":

- **G1. Migración.** `alter table public.games add column playable boolean not null default false;` `update public.games set playable = true where id = 'asteroides';` Reemplazar política `scores_insert_asteroides` por `scores_insert_playable` con `with check (game_id in (select id from public.games where playable))` (el `select` sobre `games` está permitido por su política pública). `npm run db:types`.
- **G2. Server Action.** `submitScore` valida `gameId` consultando que el juego sea `playable` (o contra el registro), no `=== "asteroides"`.
- **G3. Registro.** `lib/games/registry.ts` con `id → { Canvas }` y contrato común mínimo (`pause/resume/end/restart/destroy/press/release`, `touch`, `onStats`, `onStatus`).
- **G4. Reproductor.** `components/game-player.tsx`: sustituir `isAsteroids` y el import directo por lookup en el registro; la arena simulada queda para ids sin entrada.
- **G5. Salón.** `components/asteroids-board.tsx` → `components/score-board.tsx` (prop `gameId`); `app/salon/page.tsx` construye `realBoards: Record<id, ReactNode>` para los juegos `playable`; `components/hall-of-fame.tsx` recibe `realBoards` en lugar de `REAL_GAME_ID`/`realBoard`.
```
