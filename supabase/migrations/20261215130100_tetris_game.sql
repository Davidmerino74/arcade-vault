-- SPEC 07 (paso 6): juego nuevo TETRIS, independiente de CAÍDA.

insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('tetris', 'TETRIS', 'Encaja las piezas y limpia líneas.',
   'Rota, mueve y deja caer piezas sobre un tablero de 10×20. Completa líneas para subir de nivel y acelerar la caída. Cuidado con la pieza tuerca: tiene un hueco.',
   'PUZZLE', 'cover-tetris', 'yellow', 0, '0', 9, true);
