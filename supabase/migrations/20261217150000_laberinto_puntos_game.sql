-- SPEC 14 (paso 1): juego nuevo LABERINTO NEÓN.

insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('laberinto-puntos', 'LABERINTO NEÓN', 'Recoge bits y esquiva a los centinelas.',
   'Guía a VOLTA, una chispa de energía, por circuitos de neón recogiendo bits. Cuatro centinelas con inteligencias distintas te persiguen; los núcleos de sobrecarga te dejan formatearlos durante unos segundos. Muévete con las flechas o WASD.',
   'ARCADE', 'cover-laberinto-puntos', 'yellow', 0, '0', 13, true);
