-- SPEC 07 (G1): generalización. Qué juegos aceptan scores lo decide games.playable.

alter table public.games add column playable boolean not null default false;
update public.games set playable = true where id = 'asteroides';

drop policy "scores_insert_asteroides" on public.scores;
create policy "scores_insert_playable"
  on public.scores for insert
  to anon, authenticated
  with check (game_id in (select id from public.games where playable));
