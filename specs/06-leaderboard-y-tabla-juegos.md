# SPEC 06 — Tabla de juegos y leaderboard de Asteroides

> **Status:** Implementado
> **Depends on:** SPEC 02, SPEC 04, SPEC 05
> **Date:** 2026-12-15
> **Objective:** Crear en Supabase las tablas `games` y `scores`, leer el catálogo desde `games` y guardar y mostrar en el Salón de la Fama las puntuaciones reales (anónimas, nombre libre) de ASTEROIDES.

## Por qué existe este spec

SPEC 04 dejó Supabase conectado pero sin esquema. SPEC 05 dejó "GUARDAR PUNTUACIÓN" como mock. Este spec añade el primer esquema real y la primera escritura/lectura de datos, acotado a un solo juego para fijar el patrón antes de extenderlo.

## Scope

**In:**

- Migración `supabase/migrations/<timestamp>_games_and_scores.sql` con tablas `games` y `scores`, RLS, CHECKs e índice.
- Seed de los 9 juegos de `GAMES` en `games` (incluidos `best` y `plays` como columnas estáticas).
- Regenerar `lib/supabase/database.types.ts` (`npm run db:types`).
- Capa de datos `lib/data/games.ts` y `lib/data/scores.ts` (Server Components, `"use cache"`) que lee de Supabase.
- Biblioteca (`/biblioteca`), home, detalle (`/juegos/[id]`, `/juegos/[id]/jugar`) y Salón leen el catálogo desde `games` en lugar de `GAMES`.
- Server Action `submitScore` que inserta en `scores` y llama a `revalidateTag`.
- El modal "FIN DEL JUEGO" de Asteroides guarda la puntuación real con "GUARDAR PUNTUACIÓN"; muestra estados de error.
- Pestaña ASTEROIDES del Salón: top 10 real desde `scores`, con estado vacío "SIN PUNTUACIONES AÚN".

**Out of scope (para specs futuros):**

- Autenticación, `profiles`, `proxy.ts`, ligar scores a `user_id`.
- Leaderboard real en el detalle `/juegos/[id]`, en la home (`RECENT_SCORES`, `TOP_PLAYERS`) y en las pestañas de los otros 8 juegos (siguen con `seededScores` mock).
- `best` y `plays` calculados desde `scores`.
- Anti-trampas reales (validación en servidor de la partida, firma de score), rate limit por IP.
- Guardar scores de los otros 8 juegos (siguen con arena simulada).
- Paginación, filtros por periodo, ranking global entre juegos.
- Moderación de nombres.
- Tests automatizados.

## Data model

```sql
create table public.games (
  id    text primary key,                 -- "asteroides", "bloque-buster", ...
  title text not null,
  short text not null,
  long  text not null,
  cat   text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover text not null,
  color text not null check (color in ('cyan','magenta','yellow','green')),
  best  integer not null default 0,       -- estático, mock
  plays text not null default '0',        -- estático, mock
  position smallint not null              -- orden del catálogo (el del array GAMES)
);

create table public.scores (
  id          uuid primary key default gen_random_uuid(),
  game_id     text not null references public.games(id),
  player_name text not null check (player_name ~ '^[A-Z0-9_ ]{1,12}$'),
  score       integer not null check (score between 0 and 999999),
  created_at  timestamptz not null default now()
);
create index scores_game_score_idx on public.scores (game_id, score desc, created_at);
```

RLS (ambas tablas activadas):

- `games`: `select` para `anon` y `authenticated`; sin `insert/update/delete`.
- `scores`: `select` para todos; `insert` para `anon` y `authenticated` con `game_id = 'asteroides'`; sin `update/delete`.

```ts
// lib/data/scores.ts
export type ScoreEntry = {
  rank: number;
  name: string;
  score: number;
  date: string;
};
export function getTopScores(
  gameId: string,
  limit?: number,
): Promise<ScoreEntry[]>; // "use cache", cacheTag(`scores:${gameId}`)

// app/juegos/[id]/jugar/actions.ts
export type SubmitScoreResult =
  { ok: true } | { ok: false; error: "invalid" | "failed" };
export async function submitScore(input: {
  gameId: string;
  name: string;
  score: number;
}): Promise<SubmitScoreResult>;
```

Convenciones:

- Nombre normalizado a mayúsculas y `trim` en cliente y en la Server Action antes de insertar.
- Orden del top: `score desc, created_at asc` (gana quien llegó antes en empate).
- `date` de `ScoreEntry` formateada en el servidor (formato del mock actual).
- `lib/games.ts` conserva los tipos (`Game`, `Category`, `AccentColor`, `ScoreRow`), `CATS` y `seededScores`; deja de exportar `GAMES` como fuente de datos.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions y `generateStaticParams` con `cacheComponents`. Consultar `supabase/README.md` y la guía de RLS de Supabase.

1. **Migración.** Crear la migración con `games`, `scores`, CHECKs, índice y políticas RLS. Aplicar con `npm run db:push`. Verificar: `list_tables` muestra ambas con RLS activo.
2. **Seed.** En la misma migración (o una segunda), insertar los 9 juegos copiando los valores de `GAMES`, con `position` según el orden del array. Verificar: `select count(*) from games` = 9.
3. **Tipos.** `npm run db:types`. Verificar: `Database['public']['Tables']` incluye `games` y `scores`; `npm run build` compila.
4. **Capa de datos de juegos.** `lib/data/games.ts` con `getGames()` y `getGame(id)` (`"use cache"`, `cacheLife` larga, `cacheTag("games")`) que mapean filas a `Game`. Usa el cliente de `lib/supabase/server.ts`. Si `"use cache"` no admite `cookies()`, usar un cliente sin cookies para lecturas públicas según indique la doc. Verificar: función invocable desde una página de prueba temporal.
5. **Migrar consumidores del catálogo.** Sustituir `GAMES` por `getGames()` / `getGame()` en `app/page.tsx`, `components/library.tsx` (recibe `games` por props), `components/hall-of-fame.tsx`, `app/juegos/[id]/page.tsx` y `app/juegos/[id]/jugar/page.tsx`, incluido `generateStaticParams`. Verificar: todas las páginas se ven igual que antes con 9 juegos.
6. **Capa de scores.** `lib/data/scores.ts` con `getTopScores`. Verificar: devuelve `[]` para `asteroides` antes de guardar nada.
7. **Server Action.** `app/juegos/[id]/jugar/actions.ts` con `submitScore`: valida (`gameId === "asteroides"`, nombre con la regex, score entero en rango), inserta, llama a `revalidateTag("scores:asteroides")`. Devuelve `invalid` o `failed` sin lanzar. Verificar: llamada manual inserta una fila.
8. **Modal.** En `components/game-player.tsx`, para `asteroides`, "GUARDAR PUNTUACIÓN" llama a `submitScore`; deshabilita el botón mientras envía; muestra `PUNTUACIÓN GUARDADA_` solo en `ok`, y un mensaje de error en rojo si falla (el jugador puede reintentar). No se puede guardar dos veces la misma partida. Los otros juegos mantienen el mock.
9. **Salón.** En `components/hall-of-fame.tsx`, la pestaña ASTEROIDES muestra `getTopScores("asteroides", 10)` dentro de `<Suspense>`; vacío → "SIN PUNTUACIONES AÚN". Las otras pestañas siguen con `seededScores`. Verificar: guardar una puntuación y verla en `/salon` sin recargar la caché a mano.
10. **Limpieza.** Eliminar el array `GAMES` si ya no lo usa nada, `npm run lint` y `npm run build`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] Existen `games` y `scores` en `public` con RLS activo y la migración está versionada en `supabase/migrations/`.
- [ ] `games` contiene 9 filas con los mismos id, título, categoría y portada que el catálogo anterior.
- [ ] `/biblioteca` muestra 9 tarjetas y el chip `SHOOTER` deja 3.
- [ ] `/`, `/juegos/[id]`, `/juegos/[id]/jugar` y `/salon` muestran los mismos datos que antes del spec (salvo la pestaña ASTEROIDES).
- [ ] Con `scores` vacía, la pestaña ASTEROIDES de `/salon` muestra "SIN PUNTUACIONES AÚN".
- [ ] Tras jugar a Asteroides y pulsar "GUARDAR PUNTUACIÓN" con nombre `ANA`, se muestra `PUNTUACIÓN GUARDADA_` y existe una fila con `player_name='ANA'` y el score del HUD.
- [ ] Esa puntuación aparece en la pestaña ASTEROIDES de `/salon` tras guardar, sin vaciar caché a mano.
- [ ] El top se ordena por puntuación descendente, máximo 10 filas; en empate va primero la más antigua.
- [ ] Un nombre vacío, de más de 12 caracteres o con símbolos no se guarda y la UI lo indica.
- [ ] Con la base de datos inaccesible, el modal muestra un error y permite reintentar; la app no rompe.
- [ ] Un `insert` directo con la publishable key de un score negativo, mayor que 999999 o con `game_id` distinto de `asteroides` es rechazado por la BD.
- [ ] Un `update` o `delete` sobre `scores` con la publishable key es rechazado.
- [ ] Las pestañas de los otros 8 juegos del Salón y el leaderboard del detalle siguen mostrando datos mock.
- [ ] "GUARDAR PUNTUACIÓN" de los otros juegos sigue siendo mock.
- [ ] `get_advisors` (security) no reporta tablas sin RLS.

## Decisions

- **Yes:** tabla `games` en Supabase con seed de los 9 juegos. Es la fuente única del catálogo y permite `scores.game_id` con FK.
- **No:** vista tabular solo en UI. No resuelve persistencia.
- **Yes:** scores anónimos con nombre libre. Auth va en otro spec; no se bloquea el leaderboard por ello.
- **No:** `user_id` ni `profiles` ahora. Se añadirán por migración cuando exista auth.
- **Yes:** solo ASTEROIDES guarda y lista scores reales. Es el único con motor real (SPEC 05); los demás darían datos falsos.
- **Yes:** `best` y `plays` como columnas estáticas. Calcularlos solo para un juego dejaría el catálogo inconsistente.
- **Yes:** validación mínima en la BD (CHECK + RLS) y en la Server Action. Se acepta que no hay anti-trampas: un cliente puede enviar cualquier score en rango.
- **No:** rate limit por IP ni firma de la partida. Coste alto para un sitio de aprendizaje; se documenta como riesgo.
- **Yes:** insert vía Server Action y no desde el cliente browser. Permite `revalidateTag` y centraliza validación.
- **Yes:** RLS de `insert` limitada a `game_id = 'asteroides'`. Al activar otros juegos se amplía en su propio spec.
- **Yes:** `"use cache"` + `cacheTag` + `revalidateTag`. Encaja con `cacheComponents` y evita una consulta por visita.
- **No:** todo dinámico con Suspense. Más carga en BD sin beneficio.
- **Yes:** `position` en `games` para conservar el orden del catálogo sin depender del id.
- **No:** leaderboard en el detalle ni en la home en este spec. Se hace cuando haya más juegos reales.

## Risks

| Riesgo                                                                 | Mitigación                                                                                                                  |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Inserts anónimos permiten puntuaciones falsas o spam                  | CHECKs de rango y formato; asumido y documentado. Anti-trampas en spec futuro.                                               |
| `"use cache"` no admite `cookies()` dentro de la función cacheada | Usar cliente sin cookies para lecturas públicas, o leer cookies fuera y pasar datos como argumento (según doc de Next 16). |
| `generateStaticParams` consulta `games` en build sin env           | Fallback a lista vacía y render dinámico; el criterio de build lo detecta.                                                 |
| Nombres ofensivos                                                      | Fuera de alcance; la regex limita a `A-Z0-9_ `. Moderación en spec futuro.                                                |
| Caché obsoleta tras guardar                                           | `revalidateTag` en la acción; criterio de aceptación específico.                                                        |
| Guardado duplicado por doble clic                                      | Botón deshabilitado durante el envío y tras `ok`.                                                                        |
| Seed divergente de `lib/games.ts`                                    | Copiar valores literalmente y verificar con el criterio de las 9 filas.                                                      |

## What is **not** in this spec

- Autenticación, perfiles o scores ligados a usuario.
- Leaderboard real en detalle, home y otros 8 juegos.
- `best` y `plays` calculados.
- Anti-trampas, rate limit y moderación de nombres.
- Paginación, filtros por periodo y ranking global.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
