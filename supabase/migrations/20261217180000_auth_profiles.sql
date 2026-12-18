-- SPEC 15: perfiles con nombre de jugador único y scores ligados a la cuenta.

create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null unique
             check (username ~ '^[A-Z0-9_]{3,12}$' and username <> 'INVITADO'),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_all"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

alter table public.scores
  add column user_id uuid references public.profiles(id) on delete set null;

create index scores_user_id_idx on public.scores (user_id);

-- Crea el perfil con el nombre enviado en el registro. Si no es válido o está
-- ocupado no hace nada: el registro nunca falla por esto.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := new.raw_user_meta_data ->> 'username';
begin
  if wanted ~ '^[A-Z0-9_]{3,12}$' and wanted <> 'INVITADO' then
    insert into public.profiles (id, username)
    values (new.id, wanted)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Invitado: nombre libre salvo los registrados. Con perfil: solo el propio.
drop policy "scores_insert_playable" on public.scores;
create policy "scores_insert_playable"
  on public.scores for insert
  to anon, authenticated
  with check (
    game_id in (select id from public.games where playable)
    and (
      (
        user_id is null
        and not exists (
          select 1 from public.profiles p where p.username = trim(player_name)
        )
      )
      or (
        user_id = (select auth.uid())
        and player_name = (
          select p.username from public.profiles p where p.id = (select auth.uid())
        )
      )
    )
  );
