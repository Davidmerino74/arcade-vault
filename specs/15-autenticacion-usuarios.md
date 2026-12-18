# SPEC 15 — Registro, login y autenticación

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 04, SPEC 06
> **Date:** 2026-12-17
> **Objective:** Sustituir el `/auth` simulado por autenticación real de Supabase (email, Google y GitHub) con nombre de jugador único que firma las puntuaciones.

## Por qué existe este spec

SPEC 04 dejó Supabase conectado sin auth y SPEC 06 dejó los scores anónimos. El formulario de `/auth` solo redirige a `/biblioteca`.

## Scope

**In:**

- Registro con nombre de jugador, email y contraseña (mínimo 8 caracteres), con confirmación de email.
- Login con email y contraseña, y con Google y GitHub.
- Recuperación de contraseña: pedir correo y fijar la nueva.
- Pantalla "ELIGE TU NOMBRE" para quien no tiene perfil (OAuth, o nombre ocupado al registrarse).
- Tabla `profiles` y columna `scores.user_id`, con RLS.
- `proxy.ts` para refrescar la sesión.
- Nav (escritorio y panel móvil): nombre del jugador y "SALIR" con sesión; "Iniciar Sesión" sin ella.
- Modal "FIN DEL JUEGO" y HUD: con perfil, el nombre es fijo y el score queda ligado a la cuenta.
- El invitado sigue jugando y guardando con nombre libre, salvo nombres registrados.
- Los correos usan el SMTP por defecto de Supabase.

**Out of scope (para specs futuros):**

- SMTP propio (Resend) y plantillas de correo personalizadas.
- Página de perfil, cambio de nombre, avatar y borrado de cuenta.
- Rutas protegidas (todo el portal sigue siendo público).
- Asignar los scores anónimos antiguos a una cuenta.
- Marca de usuario verificado o "mi mejor puntuación" en el Salón.
- Magic link, 2FA, captcha, rate limit propio y moderación de nombres.
- Cliente admin / secret key.
- Tests automatizados.

## Data model

Migración `supabase/migrations/20261217180000_auth_profiles.sql`:

```sql
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null unique
             check (username ~ '^[A-Z0-9_]{3,12}$' and username <> 'INVITADO'),
  created_at timestamptz not null default now()
);

alter table public.scores
  add column user_id uuid references public.profiles(id) on delete set null;
```

- RLS de `profiles`: `select` para `anon` y `authenticated`; `insert` solo para `authenticated` con `id = auth.uid()`; sin `update` ni `delete`.
- Trigger `after insert on auth.users` (función `security definer`, `search_path = ''`): si `raw_user_meta_data->>'username'` es válido y está libre, crea el perfil; si no, no hace nada (nunca hace fallar el registro).
- La política `scores_insert_playable` se sustituye: el juego debe ser `playable` y además una de:
  - `user_id is null` y `trim(player_name)` no coincide con ningún `profiles.username`.
  - `user_id = auth.uid()` y `player_name` es el `username` de ese perfil.

```ts
// app/juegos/[id]/jugar/actions.ts
export type SubmitScoreResult =
  { ok: true } | { ok: false; error: "invalid" | "reserved" | "failed" };

// components/auth/use-session.ts (cliente; lo usan Nav y GamePlayer)
type Session =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "user"; userId: string; username: string | null };
```

Convenciones:

- El nombre se normaliza con `trim` y mayúsculas antes de validar.
- `username` se envía en `options.data` de `signUp`.
- El parámetro `next` del callback solo admite rutas relativas internas (empieza por `/` y no por `//`).

## Rutas

| Ruta                     | Qué hace                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `/auth`                  | Pestañas "INICIAR SESIÓN" (email + contraseña) y "CREAR CUENTA" (nombre + email + contraseña), Google, GitHub, invitado. |
| `/auth/callback`         | Route Handler: `exchangeCodeForSession` (OAuth, confirmación y recuperación). Sin perfil → `/auth/nombre`.               |
| `/auth/nombre`           | Elegir nombre. Sin sesión → `/auth`; con perfil → `/biblioteca`.                                                         |
| `/auth/recuperar`        | Pedir correo de recuperación.                                                                                            |
| `/auth/nueva-contrasena` | Fijar contraseña nueva. Sin sesión → `/auth/recuperar`.                                                                  |

Con sesión, `/auth` redirige a `/biblioteca` (o a `/auth/nombre` si no hay perfil).

## Estados de la UI

- Envío en curso: botón deshabilitado con texto de espera.
- Registro correcto o petición de recuperación: "REVISA TU CORREO" (mismo mensaje exista o no el email).
- Errores en rojo (`role="alert"`), en español: credenciales incorrectas, email sin confirmar, nombre ocupado, nombre no válido, contraseña corta, enlace caducado o inválido (`/auth?error=enlace`), demasiados intentos y error genérico.
- Sesión cargando: el nav reserva el hueco del botón, sin saltos.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` las guías `authentication-with-cache-components.md` y `proxy.md`, y la guía oficial de `@supabase/ssr` (proxy, PKCE). Usar `/frontend-design` para las pantallas nuevas.

1. **Configuración manual (desarrollador).** En el dashboard de Supabase: "Confirm email" activado, contraseña mínima 8, Site URL y Redirect URLs (`http://localhost:3000/**` y producción), proveedores Google y GitHub con sus apps OAuth. Los pasos se documentan en `supabase/README.md`; ningún secreto entra en el repo.
2. **Migración.** Crear y aplicar (`npm run db:push`), `npm run db:types`. Verificar: el guardado anónimo actual sigue funcionando.
3. **Sesión.** `proxy.ts` y `lib/supabase/proxy.ts` con refresco de cookies (`getClaims`), con `matcher` que excluye estáticos. Verificar: `npm run build` mantiene las rutas estáticas como antes.
4. **Callback.** `app/auth/callback/route.ts`, con validación de `next`.
5. **Email y contraseña.** `components/auth-form.tsx` con `signUp` y `signInWithPassword`, validaciones, comprobación de nombre libre y estados. Verificar: registro, correo, confirmación y login.
6. **Elegir nombre.** `app/auth/nombre/page.tsx` y su formulario (insert en `profiles`).
7. **OAuth.** Botones Google y GitHub con `signInWithOAuth`. Verificar: primer acceso pide nombre, el segundo no.
8. **Recuperación.** `/auth/recuperar` y `/auth/nueva-contrasena`, enlace "¿OLVIDASTE LA CONTRASEÑA?" en el login.
9. **Nav.** `components/auth/use-session.ts` y cambios en `components/nav.tsx`: nombre (o "ELIGE NOMBRE") y "SALIR".
10. **Scores.** `submitScore` usa `lib/supabase/server.ts`: con perfil impone `username` y `user_id` del servidor; invitado con nombre registrado → `reserved`. `components/game-player.tsx` muestra el nombre fijo y el error nuevo.
11. **Limpieza.** `npm run lint`, `npm run build`, `get_advisors` y actualizar `CLAUDE.md`.

## Acceptance criteria

- [x] `npm run build` y `npm run lint` terminan sin errores.
- [x] Registrarse muestra "REVISA TU CORREO" y no inicia sesión hasta confirmar.
- [x] El enlace de confirmación abre sesión y existe la fila en `profiles` con el nombre elegido.
- [x] Login correcto lleva a `/biblioteca` y el nav muestra el nombre; recargar mantiene la sesión.
- [x] Contraseña errónea o email sin confirmar muestran su error sin redirigir.
- [x] Un nombre ocupado, `INVITADO`, con espacios, o de menos de 3 o más de 12 caracteres se rechaza.
- [x] El primer acceso con Google o GitHub pide nombre; los siguientes no.
- [x] La recuperación permite fijar una contraseña nueva y entrar con ella.
- [x] "SALIR" cierra la sesión y el nav vuelve a "Iniciar Sesión", también en móvil.
- [x] Con sesión, `/auth` redirige a `/biblioteca`.
- [x] Con perfil, guardar un score crea una fila con su `user_id` y `username`, sin campo de nombre editable.
- [x] El invitado guarda con nombre libre (`user_id` null); con un nombre registrado ve el error y puede cambiarlo.
- [x] Un `insert` directo con la publishable key usando un nombre registrado (con o sin espacios alrededor) o un `user_id` ajeno es rechazado.
- [x] `/auth/callback?next=//evil.com` no sale del sitio.
- [x] `/salon` sigue mostrando los scores anteriores.

## Decisions

- **Yes:** email + Google + GitHub, ya presentes en el diseño de `/auth`. **No:** magic link.
- **Yes:** login con email; el nombre es un alias. **No:** login por usuario (exigiría secret key en servidor).
- **Yes:** confirmación de email obligatoria.
- **Yes:** SMTP por defecto y plantillas por defecto; suficiente para aprendizaje. **No:** Resend aún (requiere dominio verificado).
- **Yes:** un único `/auth/callback` con PKCE, compatible con las plantillas por defecto.
- **Yes:** invitados siguen guardando; los nombres registrados quedan reservados en la BD, no solo en la UI.
- **Yes:** nombre inmutable en este spec.
- **Yes:** operaciones de auth desde el cliente browser; `submitScore` en servidor.
- **Yes:** nav lee la sesión en cliente, para no volver dinámico el layout con `cacheComponents`.
- **No:** rutas protegidas; no hay contenido privado.

## Risks

| Riesgo                                                                 | Mitigación                                                                            |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| SMTP por defecto solo envía a miembros del equipo, con límite muy bajo | Probar con el correo propio; SMTP propio antes de abrir a usuarios reales.            |
| El enlace del correo abierto en otro navegador falla (PKCE)            | Mensaje de enlace inválido; la confirmación ya queda hecha y se puede iniciar sesión. |
| Un registro sin confirmar retiene el nombre                            | Asumido; borrado manual desde el dashboard.                                           |
| Scores anónimos antiguos con un nombre que alguien registre después    | Se conservan sin ligar; asumido.                                                      |
| Mismo email por contraseña y OAuth                                     | Supabase vincula identidades con email verificado; mismo perfil.                      |
| `proxy.ts` afecta al prerender o a la latencia                         | `matcher` acotado y verificación en el paso 3.                                        |

## Pendiente de verificar

Implementados los 11 pasos; falta probar con cuentas reales (`npm run dev`). Con el SMTP por defecto, usar el correo de la cuenta Supabase y abrir los enlaces en el mismo navegador.

Verificado (2026-12-18, por MCP/curl): `npm run lint` y `npm run build` sin errores (rutas estáticas intactas); `insert` anónimo con nombre registrado, con espacios o `user_id` ajeno → rechazado por RLS (401, 42501); `safeNext("//evil.com")` → `/biblioteca`; identidades `github` y `google` en `auth.identities` con un único perfil (`DAVID_MER`).

- [x] Activar Google en Supabase (`supabase/README.md`, sección 3). GitHub y email ya activados.
- [x] Revisar en el dashboard Redirect URLs y contraseña mínima 8.
- [x] Registro → "REVISA TU CORREO" sin sesión → confirmar → sesión abierta y fila en `profiles`.
- [x] Login → `/biblioteca` y nombre en el nav; recargar mantiene la sesión; `/auth` redirige.
- [x] Email sin confirmar muestra su error; un nombre ya ocupado se rechaza.
- [x] GitHub y Google piden nombre solo la primera vez.
- [x] "ELIGE TU NOMBRE" guarda el perfil.
- [x] Recuperación completa: correo → contraseña nueva → entrar con ella.
- [x] Guardar un score con sesión crea la fila con `user_id` y `username`.
- [x] Invitado con nombre registrado ve el error y puede cambiarlo.
- [x] "SALIR" con sesión real, en escritorio y móvil.
- [x] `/salon` sigue mostrando los scores anteriores.

Verificado con cuentas reales (2026-12-18). Pendiente: commit y merge de la rama.
