# SPEC 17 — Perfil solo tras confirmar el email

> **Status:** Implementado
> **Depends on:** SPEC 15, SPEC 16
> **Date:** 2026-12-18
> **Objective:** Crear la fila de `profiles` solo cuando el email de la cuenta está confirmado, para que nadie reserve nombres de jugador con emails falsos o sin confirmar.

## Por qué existe este spec

La revisión de seguridad de la autenticación (2026-12-18) detectó que `handle_new_user()` (SPEC 15) se dispara con `after insert on auth.users`. El registro por email inserta al usuario antes de confirmar, así que el perfil, y con él el nombre único e inmutable, se crea al instante. Un atacante puede reservar nombres con emails inexistentes y bloquear a invitados y a jugadores reales: la política `scores_insert_playable` impide a los invitados usar un nombre registrado.

Con OAuth (Google, GitHub) el usuario nace con `email_confirmed_at` ya relleno, así que el comportamiento actual es correcto para ese caso.

## Scope

**In:**

- Migración que redefine `public.handle_new_user()` para no crear perfil si `new.email_confirmed_at is null`.
- Trigger `after update of email_confirmed_at on auth.users` que crea el perfil cuando pasa de `null` a un valor. El trigger `after insert` se mantiene (cubre OAuth).
- Borrar los perfiles existentes de cuentas sin confirmar.
- Ajustar el texto de ayuda del registro y el aviso "REVISA TU CORREO" para indicar que el nombre se reserva al confirmar y que, si se ocupa antes, se pedirá otro.
- Documentar el cambio en `supabase/README.md`.
- Actualizar `CLAUDE.md` (sección Auth) y `lib/supabase/database.types.ts` solo si cambia (no debería).

**Out of scope (para specs futuros):**

- Rate limit y tope de puntuaciones en `submitScore`.
- Cambio de contraseña con la actual o "Secure password change".
- CAPTCHA en registro e inicio de sesión.
- Ocultar el mapeo `uuid ↔ username` de `profiles` (el `select` público se mantiene).
- Limpieza periódica de cuentas sin confirmar (`pg_cron`).
- Content-Security-Policy.
- Tests automatizados.

## Data model

Esta spec no introduce tablas ni columnas nuevas. Solo cambia la función y los triggers de `auth.users`:

```sql
-- supabase/migrations/<timestamp>_profile_on_email_confirmed.sql

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := new.raw_user_meta_data ->> 'username';
begin
  if new.email_confirmed_at is null then
    return new;
  end if;
  if wanted ~ '^[A-Z0-9_]{3,12}$' and wanted <> 'INVITADO' then
    insert into public.profiles (id, username)
    values (new.id, wanted)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_new_user();

-- Libera nombres reservados por cuentas nunca confirmadas.
delete from public.profiles p
using auth.users u
where u.id = p.id and u.email_confirmed_at is null;
```

Convenciones:

- `on_auth_user_created` (insert) no se toca: sigue creando el perfil de usuarios OAuth, que llegan confirmados.
- Si el nombre se ocupó entre el registro y la confirmación, `on conflict do nothing` no crea perfil y el callback manda a `/auth/nombre` (SPEC 15).
- Cambiar el email de una cuenta ya confirmada no vuelve a disparar el trigger (`old.email_confirmed_at` no es `null`).

## Implementation plan

Antes de empezar: usar el MCP de Supabase (`list_tables`, `get_advisors`) para comprobar el estado inicial.

1. **Estado inicial.** Con `execute_sql`, contar los perfiles cuya cuenta tiene `email_confirmed_at is null` y anotarlo. Confirmar que `on_auth_user_created` existe en `auth.users`.
2. **Migración.** Crear `supabase/migrations/<timestamp>_profile_on_email_confirmed.sql` con el SQL del modelo de datos y aplicarla con `npm run db:push`. Verificar con `execute_sql` que existen los dos triggers y que ya no quedan perfiles de cuentas sin confirmar.
3. **Textos.** En `components/auth-form.tsx` cambiar el hint del nombre y el aviso `sentTo`: el nombre se reserva al confirmar el email; si otra persona lo confirma antes, se pedirá otro. Mantener mensajes en mayúsculas como el resto de `lib/auth/messages.ts`.
4. **Documentación.** Añadir a `supabase/README.md` la sección sobre el perfil al confirmar. Actualizar la línea de Auth en `CLAUDE.md`.
5. **Verificación y cierre.** `get_advisors` (security) sin warnings nuevos, `npm run lint` y `npm run build`. Probar manualmente los tres flujos: registro por email, OAuth y colisión de nombre.

## Acceptance criteria

- [ ] Registrar una cuenta por email con nombre `PX_TEST` no crea fila en `profiles` hasta confirmar.
- [ ] Mientras la cuenta no está confirmada, un invitado puede guardar un score con el nombre `PX_TEST`.
- [ ] Al confirmar el email aparece el perfil con `username = 'PX_TEST'` y el callback lleva a `/biblioteca`.
- [ ] Si dos cuentas sin confirmar piden el mismo nombre, la primera en confirmar lo obtiene y la segunda acaba en `/auth/nombre`.
- [ ] Un login con Google o GitHub sigue creando su perfil, o lleva a `/auth/nombre` si no hay nombre válido, como antes.
- [ ] La consulta `select count(*) from public.profiles p join auth.users u on u.id = p.id where u.email_confirmed_at is null` devuelve 0 tras la migración.
- [ ] `anon` y `authenticated` no pueden ejecutar `handle_new_user()` vía RPC.
- [ ] El texto del registro indica que el nombre se reserva al confirmar el email.
- [ ] `get_advisors` (security) no añade warnings nuevos.
- [ ] `npm run lint` y `npm run build` terminan sin errores.

## Decisions

- **Yes:** trigger `after update of email_confirmed_at` más el `after insert` existente. Cubre email y OAuth con una sola función y sin cambios en el flujo de cliente.
- **No:** crear el perfil solo desde `/auth/nombre`. Obliga a un paso extra en cada registro y a quitar el trigger.
- **No:** mantener el trigger y limpiar con `pg_cron` las cuentas sin confirmar. El nombre seguiría bloqueado durante la ventana y exige una extensión.
- **Yes:** borrar en la migración los perfiles de cuentas sin confirmar. Libera los nombres ya reservados; esas cuentas no pueden iniciar sesión sin confirmar.
- **Yes:** `on conflict do nothing` ante colisión. El registro nunca falla y `/auth/nombre` ya resuelve el caso.
- **Yes:** `when (old.email_confirmed_at is null and new.email_confirmed_at is not null)` en el trigger. Evita recrear el perfil en cambios de email posteriores.
- **Yes:** esta spec solo cubre el squatting de nombres. Rate limit de scores, cambio de contraseña seguro y CAPTCHA quedan para specs propias.

## Risks

| Riesgo                                                                    | Mitigación                                                                                             |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| El `delete` borra el perfil de alguien con la confirmación desactivada | Comprobar en el paso 1 que "Confirm email" está activo y que el recuento es el esperado.               |
| Dos cuentas sin confirmar comparten el mismo nombre deseado               | La segunda en confirmar elige otro en `/auth/nombre`; el aviso del registro lo explica.               |
| Si Supabase no rellena `email_confirmed_at` al insertar en OAuth        | El callback ya manda a `/auth/nombre` cuando no hay perfil; probar Google y GitHub en el paso 5.      |
| Los scores con `user_id` de un perfil borrado quedan sin cuenta         | `scores.user_id` es `on delete set null`; solo afecta a cuentas que nunca pudieron iniciar sesión. |

## What is **not** in this spec

- Rate limit ni tope de puntuaciones en `submitScore`.
- Contraseña actual o reautenticación para cambiar la contraseña.
- CAPTCHA.
- Privacidad del mapeo `uuid ↔ username` en `profiles`.
- Limpieza periódica de cuentas sin confirmar.
- Content-Security-Policy.

Cada uno, si llega, va en su propia spec.
