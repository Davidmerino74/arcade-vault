# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Autenticación: configuración manual del dashboard (SPEC 15)

Proyecto `xmxsiikcqplpkwrcwqlm`. Ningún client secret entra en el repo: se pegan solo en el dashboard.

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
