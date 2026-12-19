# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Autenticación: configuración manual del dashboard (SPEC 15)

Proyecto `xmxsiikcqplpkwrcwqlm` (**dev**; para producción ver `PRODUCTION.md`). Ningún client secret entra en el repo: se pegan solo en el dashboard.

### 1. URLs (Authentication → URL Configuration)

- **Site URL:** `http://localhost:3000` (al desplegar, la URL de producción).
- **Redirect URLs:** `http://localhost:3000/**` y `https://<dominio-produccion>/**`.

### 2. Email (Authentication → Sign In / Providers → Email)

- Proveedor **Email** activado.
- **Confirm email** activado.
- **Minimum password length:** `8`.

SMTP y plantillas: por defecto. El SMTP por defecto solo envía a miembros del equipo de Supabase y con un límite muy bajo.

### 3. Google

1. [Google Cloud Console](https://console.cloud.google.com/) → crear proyecto → Google Auth Platform: configurar la pantalla de consentimiento (External) y añadir usuarios de prueba.
2. Clients → **Create client** → tipo **Web application**.
   - Authorized JavaScript origins: `http://localhost:3000` (y producción).
   - Authorized redirect URI: `https://xmxsiikcqplpkwrcwqlm.supabase.co/auth/v1/callback`
3. Supabase → Sign In / Providers → **Google**: activar y pegar Client ID y Client Secret.

### 4. GitHub

1. GitHub → Settings → Developer settings → OAuth Apps → **New OAuth App**.
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `https://xmxsiikcqplpkwrcwqlm.supabase.co/auth/v1/callback`
2. Generar un client secret.
3. Supabase → Sign In / Providers → **GitHub**: activar y pegar Client ID y Client Secret.

## Seguridad: configuración manual del dashboard (SPEC 16)

Checklist: `references/security/security-checklist.md`. Ningún secreto entra en el repo.

### 1. Contraseña (Authentication → Sign In / Providers → Email)

- **Minimum password length:** `8`.
- **Password requirements:** minúsculas, mayúsculas, dígitos y símbolos. El dashboard manda: `isStrongPassword` en `lib/auth/validation.ts` debe reflejarlo (si cambia uno, cambiar el otro).
- **Prevent use of leaked passwords** (leaked password protection, HaveIBeenPwned): requiere plan Pro. **Excepción documentada (2026-12-18):** el proyecto está en plan gratuito, así que sigue desactivado y el advisor `auth_leaked_password_protection` permanece en WARN. Activar al pasar a Pro.

### 2. Rate limit por IP (Authentication → Rate Limits)

- **Rate limit for sign-ups and sign-ins:** `10` requests/5 min por IP, es decir 120 por hora (aplicado el 2026-12-18; el valor por defecto era 30). Agrupa registros e inicios de sesión.
- **Rate limit for sending emails:** `2` emails/h (límite del SMTP por defecto). Limita los correos de confirmación; se resuelve con SMTP propio (fuera de SPEC 16).
- Si bloquea a usuarios legítimos tras una misma IP (aula, oficina), subir el valor. No requiere cambio de código.

### 3. Base de datos

- RLS activo en `games`, `scores` y `profiles`.
- Migración `20261218120000_revoke_rls_auto_enable.sql`: `rls_auto_enable()` (event trigger, `security definer`) no es invocable por `public`, `anon` ni `authenticated`. Verificar con `get_advisors` (security).

## Perfil al confirmar el email (SPEC 17)

- Migración `20261218140000_profile_on_email_confirmed.sql`: `handle_new_user()` no crea perfil si `email_confirmed_at` es `null`. El trigger `on_auth_user_confirmed` (`after update of email_confirmed_at`) lo crea al confirmar; `on_auth_user_created` sigue cubriendo OAuth (llega confirmado).
- Evita reservar nombres con emails falsos. Si el nombre se ocupa antes de confirmar, no hay perfil y `/auth/callback` lleva a `/auth/nombre`.
- Requiere **Confirm email** activado (ver SPEC 15). Sin eso, todo registro nace confirmado y la medida no tiene efecto.
