-- SPEC 09 (paso 1): juego nuevo SNAKE, independiente de SERPENTINA.

insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('snake', 'SNAKE', 'Come frutas, crece y no te choques.',
   'Guía a la serpiente con las flechas o WASD para comer frutas y crecer. Cada fruta suma 10 puntos y la serpiente acelera. Si chocas con un muro o con tu propio cuerpo, se acabó.',
   'ARCADE', 'cover-snake-arcade', 'cyan', 0, '0', 11, true);
