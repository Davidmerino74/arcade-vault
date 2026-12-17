# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Arcade Vault: plataforma online para jugar y competir por la puntuación más alta. UI y textos en español.

Implementado (specs en `specs/`): 01 portal visual retro, 02 home, 03 acerca + contacto, 04 integración Supabase, 05 asteroides, 06 leaderboard + tabla `games`, 07 tetris, 08 arkanoid, 09 snake, 11 controles táctiles, 12 apariencia gamepad, 13 ajolote, 14 laberinto neón (`laberinto-puntos`).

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

- Rutas: `/`, `/biblioteca`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/salon` (leaderboards), `/acerca`, `/auth`, `/api/health` (ping Supabase)
- juegos están reflejados en el fichero references/implemented-games.md para cuando lo necesites consultar.
- Clientes Supabase (`lib/supabase/`): `server.ts` (cookies, uno por request), `client.ts` (browser), `public.ts` (sin sesión; para funciones `"use cache"`).
- Datos (`lib/data/games.ts`, `scores.ts`): `"use cache"` + `cacheTag("scores:<gameId>")`. `submitScore` (`app/juegos/[id]/jugar/actions.ts`) invalida con `revalidateTag(tag, { expire: 0 })`.
- Juegos: motor puro en `lib/games/<juego>.ts`, canvas en `components/games/<juego>-canvas.tsx`, registro en `lib/games/registry.ts` (`GAME_REGISTRY`; contrato `GameHandle`, `GameStats`, `GameCanvasProps`; flags `hud` y botones `touch` por juego). `games.playable` (BD) = acepta scores; registry = tiene motor. Ambos deben coincidir.
- Táctil (obligatorio en todo juego): `touch` en el registro, `press`/`release` en el motor (misma lógica que el teclado), "TOCA PARA EMPEZAR" con `TOUCH_QUERY` (`lib/games/touch.ts`), gamepad (cruceta + A/B, SPEC 12) en `components/games/touch-controls.tsx`. Sin scroll en 375×667 y 667×375.
- Migraciones `supabase/migrations/`: una por juego nuevo (fila en `games`, política de scores).
- Contacto: `app/acerca/actions.ts` + `lib/contact.ts` (Resend).
- `references/` (`started-games/`, `templates/`, `source-assets/`): material de partida/diseño, solo lectura; el hook lo ignora.

## Skills y workflow

Spec Driven Design (skills de `Klerith/fernando-skills`, ver `skills-lock.json`):

- `/spec` → crea `specs/NN-slug.md`. `/spec-impl` → implementa por pasos. Config en `specs/.spec-config.yml` (`AutoCreateBranch: true`, `AutoCommitSteps: false`).
- `/add-game <carpeta de references/started-games o descripción>` → genera la spec de un juego nuevo (motor + HUD + leaderboard, patrón SPEC 05/06; ver `.claude/skills/add-game/patron.md`). Después implementar con `/spec-impl-game`.
- `/spec-impl-game <NN-juego-id>` → mismo flujo que `/spec-impl` (lee su `SKILL.md`) y al terminar lanza en serie `skin-designer` → `mobile-porter` → `game-performance-booster` sobre el juego. Solo specs de juego.
- Agente `game-planner` (`.claude/agents/`) → decide qué juego nuevo encaja; memoria propia (`memory: project`) + To Do en `references/game-suggestions-todo.md` (única excepción escribible en `references/`). Flujo: `game-planner` → `/add-game` → `/spec-impl-game`.
- Agente `game-jam` (`.claude/agents/`) → recibe un tema e inventa 1 juego; escribe 2–3 specs variantes + README en `specs/game-jam/<id>/` (solo ahí). Elegir una, copiarla a `specs/NN-juego-<id>.md` y `/spec-impl-game`.
- Agente `skin-designer` (`.claude/agents/`) → aplica skins `clasico` (default), `neon` y `retro` (modo oscuro) a **un** juego, el que se le indique; nunca a todos. Estado en `references/game-with-themes.md` (escribible por él).
- Agente `mobile-porter` (`.claude/agents/`) → audita con Playwright y corrige la vista en escritorio y móvil (ref. SPEC 11). `@mobile-porter [ruta o juego]`.
- Agente `game-performance-booster` (`.claude/agents/`) → recibe el id de **un** juego, mide FPS y desplazamientos de pantalla con Playwright y corrige el renderizado. `@game-performance-booster <id>`.
- Usa siempre `/frontend-design` para diseñar interfaz de usuario.

## Tooling Claude

- Hook `PostToolUse` (`Write|Edit`) → `.claude/hooks/format-lint.mjs`: Prettier, quita líneas en blanco, ESLint. Ignora `node_modules`, `.next`, `references`, `.git`.
- MCP `supabase` en `.mcp.json` (migraciones, SQL, tipos, advisors).
