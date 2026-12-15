-- SPEC 08 (paso 1): juego nuevo ARKANOID, independiente de BLOQUE BUSTER.

insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, position, playable)
values
  ('arkanoid', 'ARKANOID', 'Rompe el muro con la pelota y sobrevive a 5 niveles.',
   'Mueve la paleta con el ratón o las flechas y rebota la pelota para destruir todos los bloques. Cinco niveles con patrones distintos y una pelota cada vez más rápida. Tienes 3 vidas.',
   'ARCADE', 'cover-arkanoid', 'magenta', 0, '0', 10, true);
