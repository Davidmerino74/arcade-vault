# SPEC 16 — Medidas de seguridad básicas

> **Status:** Implementado
> **Depends on:** SPEC 04, SPEC 06, SPEC 15
> **Date:** 2026-12-18
> **Objective:** Aplicar el checklist `references/security/security-checklist.md`: verificar RLS y contraseña mínima, activar leaked password protection y límite de registros por IP, añadir headers de seguridad en Next.js y dejar sin warnings el panel de advisors de Supabase.

## Por qué existe este spec

SPEC 15 abrió el registro real de usuarios. Antes de abrir el portal conviene cerrar lo básico: cabeceras HTTP, anti-bot en el registro y los 3 warnings que hoy marca `get_advisors` (`rls_auto_enable()` ejecutable por `anon` y `authenticated`, y leaked password protection desactivado).

Estado verificado el 2026-12-18: RLS ya está activo en `games`, `scores` y `profiles`; `next.config.ts` no define `headers`.

## Scope

**In:**

- Verificar RLS activo en `games`, `scores` y `profiles` (sin cambios si ya lo está).
- Verificar contraseña mínima de 8 caracteres en el dashboard (servidor) y en el formulario.
- Activar leaked password protection en el dashboard de Supabase.
- Limitar registros/inicios de sesión por IP en el dashboard (anti-bot).
- Headers de seguridad en `next.config.ts`: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` y `Strict-Transport-Security` (solo en producción).
- Migración que revoca `EXECUTE` de `public.rls_auto_enable()` a `public`, `anon` y `authenticated`.
- Documentar los pasos manuales en `supabase/README.md`.
- Dejar `get_advisors` (security) sin warnings.
- Protección de rutas con Proxy Next.js: información sobre proxy aqui:
  [nextjs.org/docs/app/getting-started/proxy](https://nextjs.org/docs/app/getting-started/proxy)
- Ejemplo: proxy.ts
  ```
  import { NextResponse } from 'next/server'
  import type { NextRequest } from 'next/server'

  // This function can be marked `async` if using `await` inside
  export function proxy(request: NextRequest) {
    return NextResponse.redirect(new URL('/home', request.url))
  }

  // Alternatively, you can use a default export:
  // export default function proxy(request: NextRequest) { ... }

  export const config = {
    matcher: '/about/:path*',
  }
  ```

**Out of scope (para specs futuros):**

- Content-Security-Policy (ni siquiera en Report-Only).
- Captcha (Turnstile / hCaptcha) y rate limit propio en código.
- Exigir letras y números en la contraseña.
- SMTP propio, 2FA, magic link, moderación de nombres.
- Auditoría de dependencias (`npm audit`) y escaneo de secretos.
- Rate limit de `submitScore` y anti-trampas en puntuaciones.
- Tests automatizados.

## Data model

Esta spec no introduce estructuras de datos nuevas. Solo una migración de permisos:

```sql
-- supabase/migrations/<timestamp>_revoke_rls_auto_enable.sql
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
```

Headers (en `next.config.ts`, aplicados a `source: "/(.*)"`):

```ts
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  // solo si process.env.NODE_ENV === "production":
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
];
```

Convenciones:

- HSTS no se envía en desarrollo (evita fijar HTTPS en `localhost`).
- Sin `preload` en HSTS: es difícil de revertir.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` la guía de `headers` en `next.config`. Usar la skill/MCP de Supabase para advisors.

1. **Estado inicial.** Ejecutar `get_advisors` (security) y `list_tables`; anotar los 3 warnings y confirmar RLS activo en las 3 tablas. Si alguna tabla no lo tuviera, habilitarlo en la migración del paso 2.
2. **Migración.** Crear y aplicar (`npm run db:push`) la revocación de `EXECUTE` sobre `rls_auto_enable()`. Verificar: `get_advisors` ya no lista los warnings 0028 y 0029, y un `rpc/rls_auto_enable` con la publishable key devuelve error de permisos.
3. **Headers.** Añadir `headers()` a `next.config.ts` con el array anterior. Verificar con `curl -I` en `npm run dev` (sin HSTS) y en `npm run build && npm run start` (con HSTS).
4. **Dashboard Supabase (desarrollador).** Authentication → Sign In / Providers: contraseña mínima 8 y leaked password protection activado. Authentication → Rate Limits: bajar el límite de sign-ups/sign-ins por IP a 10 (la unidad del dashboard es por 5 minutos; verificar). Documentar los pasos en `supabase/README.md`; ningún secreto entra en el repo.
5. **Protección de rutas con Proxy Next.js**
6. **Verificación y cierre.** `get_advisors` (security) sin warnings, `npm run lint`, `npm run build`, probar registro y login reales (siguen funcionando), `/juegos/[id]/jugar` y `/salon` cargan con los headers activos, marcar el checklist de `references/security/security-checklist.md` y actualizar `CLAUDE.md`.

## Acceptance criteria

- [ ] `list_tables` muestra `rls_enabled: true` en `games`, `scores` y `profiles`.
- [ ] `get_advisors` (security) devuelve 0 warnings.
- [ ] Llamar a `/rest/v1/rpc/rls_auto_enable` con la publishable key es rechazado.
- [ ] Registrar una contraseña de 7 caracteres es rechazado por Supabase (no solo por el formulario).
- [ ] Registrar una contraseña filtrada conocida (p. ej. `password123`) es rechazado.
- [ ] El dashboard muestra el límite de sign-ups/sign-ins por IP en 10.
- [ ] `curl -I` a `/`, `/biblioteca` y `/juegos/<id>/jugar` incluye `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy`.
- [ ] En producción (`npm run start`) las respuestas incluyen `Strict-Transport-Security`; en `npm run dev` no.
- [ ] El portal no se puede incrustar en un `<iframe>` de otro origen.
- [ ] Registro, login (email, Google, GitHub), guardado de score y `/salon` siguen funcionando.
- [ ] `npm run lint` y `npm run build` terminan sin errores.
- [ ] Los pasos manuales están en `supabase/README.md` y el checklist de `references/security/security-checklist.md` queda marcado.

## Decisions

- **Yes:** los 3 headers del checklist más `Permissions-Policy` y HSTS. Coste cero y sin riesgo de romper el portal.
- **No:** CSP. Next inyecta scripts inline y habría que mantener nonces; merece su propia spec.
- **Yes:** HSTS solo en producción y sin `preload`. Evita fijar HTTPS en `localhost` y decisiones irreversibles.
- **Yes:** revocar `EXECUTE` de `rls_auto_enable()` a `public`, `anon` y `authenticated`. Es una función `security definer` expuesta por RPC sin necesidad.
- **Yes:** el rate limit se configura en el dashboard de Supabase. Sin captcha ni código propio, coherente con SPEC 15 (que dejó fuera captcha y rate limit propio).
- **Yes:** límite de 10 por IP. La intención era "10 signups por IP y hora"; el dashboard expresa el límite por 5 minutos y agrupa sign-ups y sign-ins, así que se fija 10 y se verifica la unidad al aplicarlo.
- **Yes:** contraseña mínima 8 ya existente; solo se verifica. **No:** exigir letras y números.
- **Yes:** `X-Frame-Options: DENY`; el portal no se incrusta en ningún sitio.

## Risks

| Riesgo                                                                           | Mitigación                                                                                           |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `rls_auto_enable()` es la función de un event trigger y revocarla lo rompe    | Es un trigger de evento (corre como propietario, no vía RPC); verificar creando una tabla de prueba. |
| Límite por IP de 10 bloquea a varios usuarios tras una misma IP (aula, oficina) | Subir el valor en el dashboard; no hay cambio de código.                                             |
| El límite también cuenta inicios de sesión                                    | Aceptado en esta spec; ajustar si aparecen bloqueos legítimos.                                       |
| HSTS mal servido fija HTTPS en el dominio                                        | `max-age` de 2 años solo en producción, sin `preload`; el hosting ya sirve HTTPS.               |
| Leaked password protection requiere plan de pago de Supabase                     | Si el plan no lo permite, el warning queda como excepción documentada en `supabase/README.md`.     |

## What is **not** in this spec

- Content-Security-Policy.
- Captcha o rate limit propio en código.
- Reglas de complejidad de contraseña.
- SMTP propio, 2FA, magic link.
- Auditoría de dependencias o secretos.
- Anti-trampas ni rate limit de puntuaciones.

Cada uno, si llega, va en su propia spec.
