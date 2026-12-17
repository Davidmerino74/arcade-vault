# Game jam: LABERINTO NEÓN

**Tema:** "LABERINTO NEÓN — recoges puntos en un laberinto con 3-4 perseguidores de IA distinta y píldoras de poder" (tabla "Sugeridos" de `references/game-suggestions-todo.md`).

## Ficha

| Campo    | Valor                                                |
| -------- | ---------------------------------------------------- |
| id       | `laberinto-puntos`                                   |
| Título   | LABERINTO NEÓN                                       |
| cat      | `ARCADE`                                             |
| color    | `yellow`                                             |
| cover    | `cover-laberinto-puntos`                             |
| position | 13 (el catálogo pasa de 13 a 14 juegos)              |
| Canvas   | 640×480, rejilla 32×24 de 20 px, arte por código     |
| Táctil   | cruceta ◀ ▲ ▼ ▶, A/B apagados, "TOCA PARA EMPEZAR"   |

VOLTA, una chispa de energía, recoge bits en circuitos de neón (PLACA BASE, NÚCLEO FRÍO, RED TRONCAL) perseguida por cuatro centinelas con IA propia: RASTREADOR (camino más corto), INTERCEPTOR (se adelanta al siguiente cruce), PATRULLA (ronda los núcleos y persigue de cerca) y ECO (sigue el rastro de hace 3 s). Los núcleos de sobrecarga permiten formatearlos. Los centinelas salen de terminales en las esquinas (sin casa central). GLOTÓN (arena simulada del mismo género) no se toca.

## Variantes

| Variante                           | Enfoque                                                               | HUD                          | Cambios fuera del juego (opcionales) | Complejidad (1–5) | Rejugabilidad (1–5) |
| ---------------------------------- | --------------------------------------------------------------------- | ---------------------------- | ------------------------------------ | ----------------- | ------------------- |
| [A](spec-a-clasico-vidas.md)       | 3 vidas, vida extra a 10000, laberintos infinitos en ciclo            | PUNTOS, VIDAS, NIVEL         | ninguno                              | 3                 | 3                   |
| [B](spec-b-apagon-contrarreloj.md) | Sin vidas, reloj global 90 s (tope 150), −10 s por captura, apagón ≤ 15 s | PUNTOS, NIVEL, TIEMPO     | `time`                               | 3                 | 4                   |
| [C](spec-c-compuertas-combo.md)    | 3 vidas, compuertas A/B que alternan cada 12 s, combo ×1–×5           | PUNTOS, VIDAS, NIVEL, COMBO  | `combo`                              | 4                 | 4                   |

## Recomendada: A

Cubre el tema de forma directa (bits, 4 IAs distintas, núcleos de poder), no toca `GameStats` ni el HUD y es la base de las otras dos: el reloj y el apagón de B o las compuertas y el combo de C pueden añadirse después en un spec propio sin rehacer el motor.

## Adoptar

Copia la elegida a `specs/14-juego-laberinto-puntos.md`, ajusta el estado y ejecuta `/spec-impl 14-juego-laberinto-puntos` (o `/spec-impl-game 14-juego-laberinto-puntos` para encadenar skins, móvil y rendimiento). Si antes se implementa otro juego, recalcula `position` y los conteos.
