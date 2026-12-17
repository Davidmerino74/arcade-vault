# Game jam: BILLAR RÁPIDO

Origen: billar-bolsillo

**Tema:** "BILLAR RÁPIDO — 7 bolas y 6 troneras contra CPU con colisiones elásticas" (fila `billar-bolsillo` de `references/game-suggestions-todo.md`).

## Ficha

| Campo    | Valor                                                                     |
| -------- | ------------------------------------------------------------------------- |
| id       | `billar-bolsillo`                                                         |
| Título   | BILLAR RÁPIDO                                                             |
| cat      | `VERSUS`                                                                  |
| color    | `cyan`                                                                    |
| cover    | `cover-billar-bolsillo`                                                   |
| position | 13 (el catálogo pasa de 13 a 14 juegos)                                   |
| Canvas   | 640×480, zona de juego 560×400, 6 troneras, 7 bolas + blanca, arte por código |

Física propia: choques bola-bola elásticos, bandas con restitución 0,8, fricción constante. Se juega con flechas (mira) y Espacio mantenido (potencia); en táctil, cruceta y botón A "TIRO". DUELO PIXEL (arena simulada) no se toca.

Nota: si SPEC 10 (MENSAJERO NEÓN, aprobada y aún sin migración) se implementa antes, hay que recalcular `position` y los conteos (+1).

## Variantes

| Variante                         | Enfoque                                                                    | HUD                          | Cambios fuera del juego (opcionales) | Complejidad (1–5) | Rejugabilidad (1–5) |
| -------------------------------- | -------------------------------------------------------------------------- | ---------------------------- | ------------------------------------ | ----------------- | ------------------- |
| [A](spec-a-duelo-frames.md)      | Frames a 4 de 7 bolas, 3 vidas, 12 niveles de CPU, victoria final          | PUNTOS, VIDAS, NIVEL         | ninguno                              | 3                 | 3                   |
| [B](spec-b-contrarreloj.md)      | Reloj global de 90 s con mesas sucesivas, tiempo por bola, tiro de banda   | PUNTOS, NIVEL, TIEMPO        | `time`                               | 4                 | 4                   |
| [C](spec-c-torneo-combo.md)      | Torneo de 5 rivales, bolas en orden 1→7, bola dorada, combo ×1–×5, 3 vidas | PUNTOS, VIDAS, NIVEL, COMBO  | `combo`                              | 4                 | 4                   |

## Recomendada: A

Es la variante con menos reglas por afinar (sin relojes ni orden obligatorio) y no toca `GameStats` ni el HUD: todo el riesgo se concentra en la física y la CPU, que son comunes a las tres. Permite validar el motor de colisiones primero; el reloj de B o el combo de C pueden ir después en un spec propio.

## Adoptar

Copia la elegida a `specs/14-juego-billar-bolsillo.md`, ajusta el estado y ejecuta `/spec-impl 14-juego-billar-bolsillo`.
