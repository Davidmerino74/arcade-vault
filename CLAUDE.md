# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Arcade Vault: plataforma online para jugar y competir por la puntuación más alta. UI y textos en español.

Implementado (specs en `specs/`): 01 portal visual retro, 02 home, 03 acerca + contacto, 04 integración Supabase, 05 asteroides, 06 leaderboard + tabla `games`, 07 tetris, 08 arkanoid, 09 snake, 11 controles táctiles, 12 apariencia gamepad, 13 ajolote, 14 laberinto neón (`laberinto-puntos`), 15 autenticación, 16 medidas de seguridad.

Pendiente: 10 mensajero neón (`mensajero-neon`), spec aprobada sin implementar.

## Comandos

- `npm run dev` / `build` / `start` / `lint` / `format` (Prettier)
- `npm run db:types` — regenera `lib/supabase/database.types.ts` (proyecto linkeado)
- `npm run db:push` — aplica `supabase/migrations/` al proyecto remoto (`--remote`)

## Stack & config notes

- Next.js 16.5.1 App Router (`app/`), React 19.3, TypeScript strict, path alias `@/*` → repo root.
- Next 16 APIs differ from training data: check `node_modules/next/dist/docs/` before writing code (e.g. global `LayoutProps<"/">` / `PageProps<"/ruta">` types instead of hand-written props).
- `next.config.ts` enables `cacheComponents` and `partialPrefetching` — dynamic data needs `<Suspense>` / `"use cache"`; read the docs before writing data-loading code.
- Tailwind CSS v4 via `@tailwindcss/turbopack` loader in `next.config.ts` (no `tailwind.config`, no PostCSS config). Tokens con `@theme inline` en `app/globals.css`.
- Supabase (`@supabase/ssr`, `@supabase/supabase-js`), Resend (email de contacto), ESLint 10 + Prettier.
- `experimental.agentFeedback` on: AGENTS.md feedback-pass instructions apply.
- Env: copiar `.env.template` → `.env.local` (`RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `NEXT_PUBLIC_SUPABASE_*`). Solo servidor: Resend; nunca secret key en `NEXT_PUBLIC_*`.

## Arquitectura

- Rutas: `/`, `/biblioteca`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/salon` (leaderboards), `/acerca`, `/auth` (+ `/auth/callback`, `/nombre`, `/recuperar`, `/nueva-contrasena`), `/api/health` (ping Supabase)
- juegos están reflejados en el fichero references/implemented-games.md para cuando lo necesites consultar.
- Clientes Supabase (`lib/supabase/`): `server.ts` (cookies, uno por request), `client.ts` (browser), `public.ts` (sin sesión; para funciones `"use cache"`).
- Datos (`lib/data/games.ts`, `scores.ts`): `"use cache"` + `cacheTag("scores:<gameId>")`. `submitScore` (`app/juegos/[id]/jugar/actions.ts`) invalida con `revalidateTag(tag, { expire: 0 })`.
- Juegos: motor puro en `lib/games/<juego>.ts`, canvas en `components/games/<juego>-canvas.tsx`, registro en `lib/games/registry.ts` (`GAME_REGISTRY`; contrato `GameHandle`, `GameStats`, `GameCanvasProps`; flags `hud` y botones `touch` por juego). `games.playable` (BD) = acepta scores; registry = tiene motor. Ambos deben coincidir.
- Táctil (obligatorio en todo juego): `touch` en el registro, `press`/`release` en el motor (misma lógica que el teclado), "TOCA PARA EMPEZAR" con `TOUCH_QUERY` (`lib/games/touch.ts`), gamepad (cruceta + A/B, SPEC 12) en `components/games/touch-controls.tsx`. Sin scroll en 375×667 y 667×375.
- Migraciones `supabase/migrations/`: una por juego nuevo (fila en `games`, política de scores).
- **BD solo por migraciones** (para replicar en producción): todo cambio de dev (DDL, políticas, grants, funciones, seeds) = `supabase/migrations/<YYYYMMDDHHMMSS>_<slug>.sql`, idempotente si es razonable → `npm run db:push` → `npm run db:types`. Nunca editar una migración ya aplicada: crear otra. MCP `supabase` solo lectura: prohibido `apply_migration` y SQL de escritura en `execute_sql` (lo bloquea `.claude/hooks/db-migrations-guard.mjs`, PreToolUse). Ajustes de dashboard (auth, rate limit) se documentan en `supabase/README.md` / `PRODUCTION.md`.
- Skins (`clasico` default, `neon`, `retro`): base en `lib/games/skins.ts`, paletas en `lib/games/<juego>-skins.ts`, selector `components/games/skin-picker.tsx` + hook `use-skin.ts`. Estado por juego en `references/game-with-themes.md` (tetris pendiente).
- Auth (SPEC 15): Supabase (email, Google, GitHub; PKCE por `/auth/callback`). `proxy.ts` refresca sesión. Cliente: `components/auth/use-session.ts` (layout estático); servidor: `getClaims()`. Perfil `profiles.username` único e inmutable, creado al confirmar el email (SPEC 17: trigger `on_auth_user_confirmed`); `scores.user_id`; RLS reserva nombres registrados a su dueño. Helpers en `lib/auth/`. Dashboard: `supabase/README.md`. Rutas públicas todas. Contraseña: `isStrongPassword` (`lib/auth/validation.ts`) debe reflejar los requisitos del dashboard (mín. 8 + minúscula, mayúscula, número, símbolo).
- Seguridad (SPEC 16): headers en `next.config.ts` (HSTS solo producción; sin CSP); `proxy.ts` redirige `/auth/recuperar` con sesión; rate limit 10/5 min por IP y excepción leaked passwords (plan Pro) en `supabase/README.md`. Sin warnings salvo ese.
- Producción: Claude NO tiene acceso. MCP, `supabase link` y `.env.local` son solo dev. Migración dev→prod: `supabase/PRODUCTION.md` + `scripts/supabase-prod-migrate.ps1` (los ejecuta el usuario).
- Contacto: `app/acerca/actions.ts` + `lib/contact.ts` (Resend).
- `references/` (`started-games/`, `templates/`, `source-assets/`, `gamepad-assets/`): material de partida/diseño, solo lectura; el hook lo ignora. Excepciones escribibles (estado): `game-suggestions-todo.md` (`game-planner`), `game-with-themes.md` (`skin-designer`), `security/audit-log.md` (`security-auditor`).

## Skills y workflow

Spec Driven Design. Skills de invocación manual (`/nombre`), definidas en `.claude/skills/<nombre>/SKILL.md`:

- `/spec` → crea `specs/NN-slug.md`. `/spec-impl` → implementa por pasos. Ambas de `Klerith/fernando-skills` (`skills-lock.json`). Config en `specs/.spec-config.yml` (`AutoCreateBranch: true`, `AutoCommitSteps: false`).
- `/add-game <carpeta de references/started-games o descripción>` → spec de juego nuevo.
- `/spec-impl-game <NN-juego-id>` → implementa la spec del juego y lanza en serie `skin-designer` → `mobile-porter` → `game-performance-booster`.
- Usa siempre `/frontend-design` para diseñar interfaz de usuario.

Flujo juego nuevo: `game-planner` → `/add-game` → `/spec-impl-game`. Alternativa: `game-jam` → copiar la variante elegida a `specs/NN-juego-<id>.md` → `/spec-impl-game`.

Agentes (definición y detalle en `.claude/agents/<nombre>.md`; memoria en `.claude/agent-memory/<nombre>/`):

| Agente                     | Qué hace                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `game-planner`             | Decide qué juego nuevo encaja y lleva el To Do                                                                 |
| `game-jam`                 | Tema → 1 juego, 2–3 specs variantes en `specs/game-jam/`                                                       |
| `skin-designer`            | Aplica las skins a **un** juego                                                                                |
| `mobile-porter`            | Audita y corrige la vista en escritorio y móvil                                                                |
| `game-performance-booster` | Mide y corrige el rendimiento de **un** juego                                                                  |
| `security-auditor`         | "audita/revisa seguridad": informe de BD y app + bitácora `references/security/audit-log.md`; no cambia código |

## Tooling Claude

- Hook `PostToolUse` (`Write|Edit`) → `.claude/hooks/format-lint.mjs`: Prettier, quita líneas en blanco, ESLint. Ignora `node_modules`, `.next`, `references`, `.git`.
- MCP `supabase` en `.mcp.json` (lectura: migraciones, SQL SELECT, tipos, advisors). Hook `PreToolUse` `db-migrations-guard.mjs` bloquea `apply_migration` y SQL de escritura.
- MCP Playwright (no está en `.mcp.json`; configurarlo aparte): lo usan `mobile-porter` y `game-performance-booster`.
