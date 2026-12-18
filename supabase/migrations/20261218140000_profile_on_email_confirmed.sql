-- SPEC 17: el perfil (y su nombre único) solo se crea con el email confirmado.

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

-- on_auth_user_created (insert) se mantiene: los usuarios OAuth llegan confirmados.
create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_new_user();

-- Libera nombres reservados por cuentas nunca confirmadas.
delete from public.profiles p
using auth.users u
where u.id = p.id and u.email_confirmed_at is null;
