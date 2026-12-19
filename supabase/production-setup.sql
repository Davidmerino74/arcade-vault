-- Arcade Vault: estado final del esquema para pegar en el SQL Editor de PRODUCCIÓN.
-- Equivale a las 11 migraciones de supabase/migrations/ (sin pasos intermedios).
-- Ejecutar en un proyecto vacío. Pegar y ejecutar cada bloque por orden (o todo de una vez).
-- Genera datos: solo el catálogo `games`. Usuarios, perfiles y scores NO se copian aquí.

-- =====================================================================
-- BLOQUE 1: tablas, índice y RLS (SPEC 06, 07 G1, 15)
-- =====================================================================

create table public.games (
  id       text primary key,
  title    text not null,
  short    text not null,
  long     text not null,
  cat      text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover    text not null,
  color    text not null check (color in ('cyan','magenta','yellow','green')),
  best     integer not null default 0,
  plays    text not null default '0',
  position smallint not null,
  playable boolean not null default false
);

create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null unique
             check (username ~ '^[A-Z0-9_]{3,12}$' and username <> 'INVITADO'),
  created_at timestamptz not null default now()
);

create table public.scores (
  id          uuid primary key default gen_random_uuid(),
  game_id     text not null references public.games(id),
  player_name text not null check (player_name ~ '^[A-Z0-9_ ]{1,12}$'),
  score       integer not null check (score between 0 and 999999),
  created_at  timestamptz not null default now(),
  user_id     uuid references public.profiles(id) on delete set null
);

create index scores_game_score_idx on public.scores (game_id, score desc, created_at);
create index scores_user_id_idx    on public.scores (user_id);

alter table public.games    enable row level security;
alter table public.scores   enable row level security;
alter table public.profiles enable row level security;

create policy "games_select_public"
  on public.games for select
  to anon, authenticated
  using (true);

create policy "scores_select_public"
  on public.scores for select
  to anon, authenticated
  using (true);

create policy "profiles_select_all"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

-- Invitado: nombre libre salvo los registrados. Con perfil: solo el propio.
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

-- =====================================================================
-- BLOQUE 2: perfil automático al confirmar el email (SPEC 15 + 17)
-- =====================================================================

create function public.handle_new_user()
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

-- OAuth llega ya confirmado: se cubre en el insert.
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Email/contraseña: el perfil nace al confirmar.
create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_new_user();

-- (SPEC 16) rls_auto_enable() solo existe si el proyecto tiene "RLS automático".
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end
$$;

-- =====================================================================
-- BLOQUE 3: catálogo de juegos (14 filas)
-- =====================================================================

insert into public.games (id, title, short, long, cat, cover, color, best, plays, position, playable) values
  ('bloque-buster', 'BLOQUE BUSTER', 'Rebota la pelota y destruye muros de neón.', 'Pilota una nave-paleta y rebota un núcleo de plasma para pulverizar muros de bloques cromáticos. Cada nivel reorganiza la grilla en patrones imposibles. ¿Hasta dónde llegará tu racha?', 'ARCADE', 'cover-bricks', 'cyan', 28450, '12.4K', 0, false),
  ('caida', 'CAÍDA', 'Encaja las piezas antes de que el techo te aplaste.', 'Piezas geométricas descienden desde la oscuridad. Rótalas, encástralas y limpia líneas para sobrevivir. La velocidad aumenta sin piedad cada 10 líneas.', 'PUZZLE', 'cover-tetro', 'magenta', 184220, '31.8K', 1, false),
  ('serpentina', 'SERPENTINA', 'Crece sin morder tu propia cola.', 'Una serpiente de luz recorre la grilla buscando núcleos magenta. Cada bocado la alarga y la hace más veloz. Un movimiento en falso y se devora a sí misma.', 'ARCADE', 'cover-snake', 'green', 7820, '9.1K', 2, false),
  ('gloton', 'GLOTÓN', 'Devora puntos y escapa de los fantasmas.', 'Un círculo glotón patrulla un laberinto coleccionando puntos luminosos. Cuatro espectros lo persiguen, pero cada cierto tiempo aparece una píldora que invierte los papeles.', 'ARCADE', 'cover-glot', 'yellow', 96400, '27.2K', 3, false),
  ('invasores', 'INVASORES', 'Defiende el planeta de filas alienígenas.', 'Olas de pixeles hostiles descienden formación tras formación. Mueve tu cañón en horizontal y abre fuego con precisión, antes de que toquen la superficie.', 'SHOOTER', 'cover-invaders', 'green', 54190, '18.0K', 4, false),
  ('rocas', 'ROCAS', 'Pulveriza asteroides en gravedad cero.', 'Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños. Cuidado con los OVNIs en el horizonte.', 'SHOOTER', 'cover-rocas', 'yellow', 41200, '15.6K', 5, false),
  ('ranaria', 'RANARIA', 'Cruza la autopista de pixeles.', 'Salta entre carriles de coches a toda velocidad y troncos a la deriva en el río. Llega a los nenúfares antes de que se acabe el tiempo.', 'ARCADE', 'cover-rana', 'green', 18900, '6.4K', 6, false),
  ('duelo-pixel', 'DUELO PIXEL', 'Dos paletas. Una pelota. Reflejos máximos.', 'El duelo más puro: dos paletas verticales se enfrentan por rebotar una pelota luminosa. Modo solitario contra la CPU o partida local a dos jugadores.', 'VERSUS', 'cover-duelo', 'cyan', 24, '4.2K', 7, false),
  ('asteroides', 'ASTEROIDES', 'Sobrevive al campo de asteroides.', 'Pilota tu nave en un espacio sin bordes. Dispara para partir los asteroides en fragmentos cada vez más pequeños y atrapa el disparo triple cuando aparezca.', 'SHOOTER', 'cover-asteroides', 'cyan', 0, '0', 8, true),
  ('tetris', 'TETRIS', 'Encaja las piezas y limpia líneas.', 'Rota, mueve y deja caer piezas sobre un tablero de 10×20. Completa líneas para subir de nivel y acelerar la caída. Cuidado con la pieza tuerca: tiene un hueco.', 'PUZZLE', 'cover-tetris', 'yellow', 0, '0', 9, true),
  ('arkanoid', 'ARKANOID', 'Rompe el muro con la pelota y sobrevive a 5 niveles.', 'Mueve la paleta con el ratón o las flechas y rebota la pelota para destruir todos los bloques. Cinco niveles con patrones distintos y una pelota cada vez más rápida. Tienes 3 vidas.', 'ARCADE', 'cover-arkanoid', 'magenta', 0, '0', 10, true),
  ('snake', 'SNAKE', 'Come frutas, crece y no te choques.', 'Guía a la serpiente con las flechas o WASD para comer frutas y crecer. Cada fruta suma 10 puntos y la serpiente acelera. Si chocas con un muro o con tu propio cuerpo, se acabó.', 'ARCADE', 'cover-snake-arcade', 'cyan', 0, '0', 11, true),
  ('ajolote', 'AJOLOTE', 'Cruza la calzada y el canal hasta tu refugio.', 'Guía a un ajolote entre triciclos, combis y camiones, salta sobre trajineras y lirios, y llena los cuatro refugios antes de que se acabe el tiempo.', 'ARCADE', 'cover-ajolote', 'magenta', 0, '0', 12, true),
  ('laberinto-puntos', 'LABERINTO NEÓN', 'Recoge bits y esquiva a los centinelas.', 'Guía a VOLTA, una chispa de energía, por circuitos de neón recogiendo bits. Cuatro centinelas con inteligencias distintas te persiguen; los núcleos de sobrecarga te dejan formatearlos durante unos segundos. Muévete con las flechas o WASD.', 'ARCADE', 'cover-laberinto-puntos', 'yellow', 0, '0', 13, true);

-- =====================================================================
-- VERIFICACIÓN (debe dar: games 14, playable 6, triggers 2, políticas 5)
-- =====================================================================
select
  (select count(*) from public.games)                                         as games,
  (select count(*) from public.games where playable)                          as playable,
  (select count(*) from pg_trigger
     where tgrelid = 'auth.users'::regclass and tgname in ('on_auth_user_created','on_auth_user_confirmed')) as triggers,
  (select count(*) from pg_policies where schemaname = 'public')              as policies;
