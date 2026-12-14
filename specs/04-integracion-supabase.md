# SPEC 04 — Integración base de Supabase

> **Status:** Implementado
> **Depends on:** —
> **Date:** 2026-12-14
> **Objective:** Conectar la app Next.js al proyecto Supabase remoto con clientes server y browser tipados, CLI versionada y una ruta `/api/health` que verifica la conexión.

## Por qué existe este spec

Los próximos specs (puntuaciones, perfiles, progreso en juegos) necesitan Supabase. Este spec deja solo la fontanería lista y verificable, sin tablas ni auth, para que cada feature futura añada su esquema en su propio spec.

## Scope

**In:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`; devDependency `supabase` (CLI).
- `supabase init` → `supabase/config.jsonc` y `supabase/migrations/` (vacía) versionados.
- Enlace al proyecto remoto (`supabase link --project-ref xmxsiikcqplpkwrcwqlm`), paso manual del desarrollador.
- `lib/supabase/server.ts` (`createClient()` async con `cookies()` de `next/headers`) y `lib/supabase/client.ts` (`createClient()` para Client Components).
- Tipos generados en `lib/supabase/database.types.ts`; ambos clientes tipados con `Database`.
- Scripts npm `db:types` y `db:push`.
- Ruta `app/api/health/route.ts` (GET) que comprueba la conexión.
- Variables en `.env.template`.

**Out of scope (para specs futuros):**

- Tablas, migraciones con esquema, RLS (`profiles`, `scores`, progreso).
- Autenticación real en `/auth`, sesión en nav y `proxy.ts` de refresco de sesión.
- Cliente admin / `SUPABASE_SECRET_KEY`.
- Stack local con Docker (`supabase start`).
- Sustituir datos mock (`lib/games.ts`, `lib/home.ts`).
- Tests automatizados.

## Data model

Sin tablas nuevas. Solo configuración y tipos.

```bash
# .env.template (añadir)
NEXT_PUBLIC_SUPABASE_URL=https://xmxsiikcqplpkwrcwqlm.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_Qncdd7F_RULMOoGATODL9Q_cZXY3L_r
```

```ts
// lib/supabase/database.types.ts — generado, no editar a mano
export type Database = {
  public: { Tables: {}; Views: {}; Functions: {} /* ... */ };
};

// Respuesta de /api/health
type HealthResponse =
  | { ok: true; supabase: "up" }
  | { ok: false; supabase: "down" | "misconfigured" };
```

Scripts npm:

- `db:types`: `supabase gen types typescript --linked --schema public > lib/supabase/database.types.ts`
- `db:push`: `supabase db push`

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Route Handlers, `cookies()`, `connection()` y `cacheComponents` (rutas dinámicas). Consultar la guía oficial de `@supabase/ssr` para Next.js App Router.

1. **Dependencias.** `npm install @supabase/supabase-js @supabase/ssr` y `npm install -D supabase`. Verificar: `npm run build` compila.
2. **CLI.** `npx supabase init` (sin generar config de VS Code/IntelliJ). Confirmar que `supabase/.temp/` queda ignorado por git. Crear `supabase/migrations/.gitkeep`, porque git no versiona carpetas vacías. Paso manual del desarrollador: `npx supabase login` + `npx supabase link --project-ref xmxsiikcqplpkwrcwqlm`.
3. **Entorno.** Añadir las 2 variables a `.env.template` con comentario. El desarrollador las copia a `.env.local` (URL y publishable key desde el dashboard o el MCP). No sobrescribir `.env.local`.
4. **Tipos.** Añadir scripts `db:types` y `db:push`. Ejecutar `npm run db:types` → `lib/supabase/database.types.ts`.
5. **Cliente server.** `lib/supabase/server.ts`: `createServerClient<Database>` con `getAll`/`setAll` sobre `await cookies()`; `setAll` envuelto en try/catch (llamado desde Server Component). Lanza error claro si faltan env.
6. **Cliente browser.** `lib/supabase/client.ts`: `createBrowserClient<Database>` con las mismas env.
7. **Health.** `app/api/health/route.ts` GET: dinámico (`await connection()` o lo que indique la doc). Env ausentes → 503 `misconfigured`. Si están, `fetch(`${URL}/auth/v1/settings`, { headers: { apikey } })` con timeout de 5 s: 2xx → 200 `up`; error, timeout o no-2xx → 503 `down`. Nunca incluye claves en la respuesta.
8. **Limpieza.** `npm run lint` y `npm run build` sin errores.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `package.json` incluye `@supabase/supabase-js`, `@supabase/ssr` y devDependency `supabase`, más scripts `db:types` y `db:push`.
- [ ] `supabase/config.jsonc` y `supabase/migrations/.gitkeep` están versionados; `supabase/.temp/` no aparece en `git status`.
- [ ] `npm run db:types` regenera `lib/supabase/database.types.ts` sin errores.
- [ ] `lib/supabase/server.ts` y `lib/supabase/client.ts` exportan `createClient` tipado con `Database`.
- [ ] Con `.env.local` válido, `GET /api/health` responde 200 `{"ok":true,"supabase":"up"}`.
- [ ] Con publishable key inválida, `GET /api/health` responde 503 `{"ok":false,"supabase":"down"}`.
- [ ] Sin las env, `GET /api/health` responde 503 `{"ok":false,"supabase":"misconfigured"}` y la app no rompe en otras rutas.
- [ ] Ninguna página existente cambia de comportamiento (`/`, `/biblioteca`, `/salon`, `/auth`, `/acerca`).
- [ ] `.env.template` lista `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; `.env.local` sigue ignorado.
- [ ] No existe `proxy.ts` ni `middleware.ts`.

## Decisions

- **Yes:** solo infraestructura. Auth y datos van en specs propios.
- **No:** tablas en este spec, ni siquiera `games`. Cada feature trae su esquema.
- **Yes:** `@supabase/ssr` con clientes server/browser. Patrón oficial para App Router con cookies.
- **No:** cliente admin / secret key. Sin caso de uso aún; reduce superficie de fuga.
- **Yes:** publishable key (`sb_publishable_...`) en lugar de la `anon` legacy. Formato actual de Supabase.
- **No:** `proxy.ts` de refresco de sesión. Sin auth no hay sesión; va con el spec de auth.
- **Yes:** CLI como devDependency. Versión fijada y reproducible.
- **Yes:** proyecto remoto enlazado. Sin Docker; coincide con `.mcp.json`.
- **No:** stack local Docker. Coste de setup sin beneficio ahora.
- **Yes:** `/api/health` vía `auth/v1/settings`. Valida URL y key sin necesitar tablas; reutilizable como healthcheck.
- **No:** script npm de comprobación. No prueba la app en runtime.

## Risks

| Riesgo                                                                 | Mitigación                                                                                                  |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `cacheComponents` prerenderiza `/api/health` y cachea el resultado | Marcar la ruta dinámica (`connection()` según doc de Next 16); el criterio con key inválida lo detecta. |
| `supabase link` exige login y puede pedir la contraseña de BD       | Paso manual documentado; `db:types` usa `--linked`.                                                      |
| Tipos vacíos (sin tablas) confunden                                   | Esperado; se regeneran en cada spec que añada esquema.                                                      |
| `setAll` falla al llamarse desde Server Component                    | try/catch según patrón oficial; el refresco real llegará con `proxy.ts`.                                |
| Publishable key expuesta en cliente                                    | Es pública por diseño; la seguridad dependerá de RLS en specs futuros.                                    |

## What is **not** in this spec

- Tablas, migraciones con esquema o RLS.
- Autenticación real y `proxy.ts`.
- Cliente admin / secret key.
- Stack local con Docker.
- Datos reales en páginas existentes.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
