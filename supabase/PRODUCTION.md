# Producción: migrar dev → prod

Dev = proyecto `xmxsiikcqplpkwrcwqlm` (MCP, `supabase link`, `.env.local`). Producción es un proyecto aparte. **Claude no tiene acceso a prod**: todo esto lo ejecutas tú en tu terminal. No pegues cadenas de conexión de prod en el chat ni las guardes en el repo.

Qué pasa a prod: esquema y catálogo (migraciones), usuarios (`auth.users` + `auth.identities`), `profiles` y `scores`. Qué NO: configuración de Auth, secretos OAuth, SMTP (checklist abajo).

## 0. Requisitos

- PostgreSQL 17 client tools (`psql`, `pg_dump`) en PATH. Node (`npx supabase`).
- Contraseña de DB de prod (Dashboard prod → Database → Settings; resetear si hace falta).
- Cadenas **Session pooler** (Connect → Session pooler, puerto 5432) de dev y prod.
- Prod recién creado y vacío. Ideal: crearlo con la opción "RLS automático" igual que dev; si no, la migración `20261218120000` es idempotente y no falla.

## 1. Ensayo (recomendado)

Crea un proyecto Supabase desechable, úsalo como `PROD_DB_URL`, ejecuta todo y bórralo. Después repite con el real.

## 2. Ejecución

```powershell
$env:DEV_DB_URL  = 'postgresql://postgres.<ref-dev>:<pwd>@aws-0-<region>.pooler.supabase.com:5432/postgres'
$env:PROD_DB_URL = 'postgresql://postgres.<ref-prod>:<pwd>@aws-0-<region>.pooler.supabase.com:5432/postgres'
pwsh scripts/supabase-prod-migrate.ps1            # todo, con confirmación escribiendo el ref de prod
# o por pasos: -Step precheck | schema | dump | restore | verify
```

Qué hace: `precheck` (prod sin usuarios) → `schema` (`supabase db push --db-url`, aplica las 11 migraciones sin hacer `link`) → `dump` (solo 5 tablas, a carpeta temporal) → `restore` (transacción única, triggers desactivados, vacía games/scores/profiles antes) → `verify` (conteos dev = prod y triggers de `auth.users`) → borra el dump (tiene emails y hashes).

Conteos esperados hoy: users 2, identities 3, games 14, profiles 2, scores 10.

Al terminar: `Remove-Item Env:DEV_DB_URL, Env:PROD_DB_URL`.

## 3. Checklist del dashboard de prod

Espejo de `supabase/README.md` (SPEC 15/16/17). Ningún secreto entra en el repo.

1. **URL Configuration:** Site URL = `https://<dominio-prod>`; Redirect URLs = `https://<dominio-prod>/**` (sin localhost).
2. **Email:** proveedor activado; **Confirm email ON** (SPEC 17 depende de ello); mín. 8; requisitos minúscula + mayúscula + número + símbolo (= `isStrongPassword` en `lib/auth/validation.ts`).
3. **Rate limits:** sign-ups/sign-ins 10 por 5 min por IP.
4. **SMTP propio** (p. ej. Resend SMTP): el SMTP por defecto solo envía a miembros del equipo y con límite mínimo; sin esto los usuarios nuevos no reciben confirmación.
5. **Google:** en Google Cloud añade el redirect `https://<ref-prod>.supabase.co/auth/v1/callback` y el origin de prod al mismo client (o crea otro); pega Client ID/Secret en prod.
6. **GitHub:** una OAuth App solo admite un callback → crea una **nueva** para prod (callback `https://<ref-prod>.supabase.co/auth/v1/callback`) y pega sus credenciales en prod.
7. **Leaked password protection:** solo con plan Pro. Sin Pro, el advisor `auth_leaked_password_protection` queda en WARN (excepción ya documentada).
8. **Advisors** (Security + Performance) en el dashboard de prod: sin errores.

## 4. Hosting (Vercel u otro)

Variables de entorno de producción (nunca `NEXT_PUBLIC_` para secretos):

| Variable                               | Valor                                      |
| -------------------------------------- | ------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`             | URL del proyecto prod                      |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key de prod                    |
| `RESEND_API_KEY`                       | clave Resend (solo servidor)               |
| `CONTACT_TO_EMAIL`                     | destino del formulario                     |
| `CONTACT_FROM_EMAIL`                   | remitente con dominio verificado en Resend |

`.env.local` sigue apuntando a dev.

## 5. Verificación en prod

- SQL Editor: `select tgname from pg_trigger where tgrelid='auth.users'::regclass and not tgisinternal;` → `on_auth_user_created`, `on_auth_user_confirmed`.
- Login con email, Google y GitHub con un usuario migrado (conserva contraseña e identidad; debe volver a iniciar sesión porque los JWT son de otro proyecto).
- Registrar un usuario nuevo: confirma el email → se crea el perfil.
- Enviar una puntuación y verla en `/salon`.

## 6. Después

Cada migración nueva: probar en dev y luego `npx supabase db push --db-url $env:PROD_DB_URL`. No hacer `supabase link` a prod ni cambiar `.mcp.json`: Claude seguiría apuntando solo a dev.
