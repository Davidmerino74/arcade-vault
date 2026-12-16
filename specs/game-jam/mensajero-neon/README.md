# Game jam: MENSAJERO NEÓN

**Tema:** "CRUCE TRÁFICO — cruzas carriles de tráfico y ríos con troncos hasta bahías de meta; puntos por fila, bahía y tiempo".

## Ficha

| Campo    | Valor                                            |
| -------- | ------------------------------------------------ |
| id       | `mensajero-neon`                                 |
| Título   | MENSAJERO NEÓN                                   |
| cat      | `ARCADE`                                         |
| color    | `magenta`                                        |
| cover    | `cover-mensajero-neon`                           |
| position | 12 (el catálogo pasa de 12 a 13 juegos)          |
| Canvas   | 640×480, rejilla 16×12, arte y sonido por código |

KIP, robot mensajero monorrueda, cruza avenidas y canales de una ciudad portuaria hasta las bahías de carga. RANARIA (arena simulada del mismo género) no se toca.

## Variantes

| Variante                          | Enfoque                                              | HUD                                 | Cambios fuera del juego (opcionales) | Complejidad (1–5) | Rejugabilidad (1–5) |
| --------------------------------- | ---------------------------------------------------- | ----------------------------------- | ------------------------------------ | ----------------- | ------------------- |
| [A](spec-a-distritos.md)          | 3 vidas, 30 s por entrega, distritos infinitos       | PUNTOS, VIDAS, NIVEL, TIEMPO        | `time`                               | 3                 | 3                   |
| [B](spec-b-turno-contrarreloj.md) | Sin vidas, reloj global, bahía URGENTE ×3, batería   | PUNTOS, NIVEL, TIEMPO, ENTREGAS     | `time`, `deliveries`                 | 3                 | 4                   |
| [C](spec-c-rutas-combo.md)        | 5 rutas, destino por símbolo, combo ×5, turbo, final | PUNTOS, VIDAS, NIVEL, TIEMPO, COMBO | `time`, `combo`                      | 4                 | 4                   |

## Recomendada: A

Cubre el tema de forma directa (fila, bahía, tiempo), tiene menos reglas que ajustar y solo añade un campo al HUD. Base sólida; el destino y el combo de C pueden ir en un spec posterior.

## Adoptar

Copia la elegida a `specs/10-juego-mensajero-neon.md`, ajusta el estado y ejecuta `/spec-impl 10-juego-mensajero-neon`.
