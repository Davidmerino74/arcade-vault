-- SPEC 13 (paso 1): juego nuevo AJOLOTE.

insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('ajolote', 'AJOLOTE', 'Cruza la calzada y el canal hasta tu refugio.',
   'Guía a un ajolote entre triciclos, combis y camiones, salta sobre trajineras y lirios, y llena los cuatro refugios antes de que se acabe el tiempo.',
   'ARCADE', 'cover-ajolote', 'magenta', 0, '0', 12, true);
