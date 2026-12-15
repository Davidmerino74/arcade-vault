-- SPEC 06: catálogo de juegos y puntuaciones.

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
  position smallint not null
);

create table public.scores (
  id          uuid primary key default gen_random_uuid(),
  game_id     text not null references public.games(id),
  player_name text not null check (player_name ~ '^[A-Z0-9_ ]{1,12}$'),
  score       integer not null check (score between 0 and 999999),
  created_at  timestamptz not null default now()
);

create index scores_game_score_idx
  on public.scores (game_id, score desc, created_at);

alter table public.games  enable row level security;
alter table public.scores enable row level security;

create policy "games_select_public"
  on public.games for select
  to anon, authenticated
  using (true);

create policy "scores_select_public"
  on public.scores for select
  to anon, authenticated
  using (true);

create policy "scores_insert_asteroides"
  on public.scores for insert
  to anon, authenticated
  with check (game_id = 'asteroides');
