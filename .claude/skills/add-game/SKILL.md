---
name: add-game
description: Genera la spec para añadir un juego real (motor + HUD + leaderboard Supabase) a Arcade Vault, partiendo de references/started-games/ o desde cero. Úsalo antes de escribir código de un juego nuevo.
disable-model-invocation: true
argument-hint: "<carpeta de references/started-games, ej. 03-tetris, o descripción del juego>"
allowed-tools: Read, Glob, Grep, Write, AskUserQuestion, Bash(ls:*), Bash(cat:*), Bash(date:*), Bash(grep:*)
---

# /add-game — Spec de un juego nuevo con leaderboard

## Contexto de sesión

Fecha de hoy (úsala en la cabecera de la spec, nunca la adivines):
!`date +%F`

Specs existentes:
!`ls specs/ 2>/dev/null || echo "No existe specs/"`

Juegos de referencia disponibles:
!`ls references/started-games/ 2>/dev/null || echo "No existe references/started-games/"`

Hardcodes de `asteroides` aún presentes (si salen ficheros → modo **generalización**; si no → modo **solo añadir**):
!`grep -rlE "isAsteroids|REAL_GAME_ID|gameId !== \"asteroides\"|scores_insert_asteroides" app components lib supabase 2>/dev/null || echo "NINGUNO"`

---

Este skill produce **una spec** en `specs/` que sigue el patrón de SPEC 05 (motor + componente + HUD) y SPEC 06 (tabla `games`, `scores`, Server Action, Salón). **No escribes código.** La implementación se hace después con `/spec-impl`.

Responde en el idioma del prompt inicial (español por defecto en este repo).

## Ficheros del skill

- `patron.md` — mapa técnico del patrón real del repo. Léelo siempre.
- `template.md` — estructura de la spec a generar.

## Fases

### Fase 1 — Contexto

1. Lee `CLAUDE.md`, `AGENTS.md`, `specs/05-juego-asteroides.md`, `specs/06-leaderboard-y-tabla-juegos.md` y `patron.md`.
2. Lee las dos specs más recientes de `specs/` para igualar idioma, estados (`Borrador`, `Implementado`…) y cabeceras.
3. Determina el **origen** según `$ARGUMENTS`:
   - **Coincide con una carpeta de `references/started-games/`**: lee `game.js`, `index.html`, `README.md`/`CLAUDE.md`, `style.css`, `levels.js`, assets (sonidos, spritesheets) y las specs internas si existen. Inventaría: mecánicas, estados, puntuación, vidas/niveles, controles, globals mutables, dependencias del DOM, assets, tamaño de canvas.
   - **Otra cosa**: es un juego desde cero. Si `$ARGUMENTS` está vacío, pide una descripción de **una frase**; si no cabe en una frase, propón dividir.
4. Determina el **modo**:
   - **Generalización**: el bloque de hardcodes de arriba lista ficheros. La spec debe incluir el bloque "Generalización" de `template.md` antes de añadir el juego.
   - **Solo añadir**: no hay hardcodes (ya se generalizó). Omite ese bloque y usa el registro existente (`lib/games/registry.ts`).
5. Si el juego depende de comportamientos que Asteroides no cubre (sonido, spritesheets, varios niveles de datos, 2 jugadores), anótalos para Fase 2.

### Fase 2 — Preguntas

Usa `AskUserQuestion` en bloques de 3–5, recomendación primero y etiquetada. No asumas. Cubre siempre:

- **Identidad**: `id` (kebab, minúsculas, único en `games`), título, `short`/`long`, `cat` (`ARCADE|PUZZLE|SHOOTER|VERSUS`), `color` (`cyan|magenta|yellow|green`), nombre de la portada `cover-<id>`.
- **Gameplay**: mecánicas dentro/fuera, condición de game over, stats que muestra el HUD (`score`, `lives`, `level` u otras como `lines`).
- **Controles**: teclas del juego; pausa por defecto `P`/`Esc`; PULSA ESPACIO inicial.
- **Assets y sonido**: ¿se portan? (`public/games/<id>/`). Por defecto, sonido fuera de alcance.
- **Aspecto**: original escalado (recomendado) o recoloreado con tokens neón.
- **Canvas**: tamaño lógico y proporción (el original), escalado HiDPI.
- **Táctil** (obligatorio, SPEC 11): qué botones (`pad`/`action`), cuáles repiten y si hay arrastre sobre el canvas.
- **Leaderboard**: top 10 real con las mismas reglas que SPEC 06 (anónimo, nombre `^[A-Z0-9_ ]{1,12}$`, score 0–999999). Si el juego puntúa por encima de 999999 o con otra escala, pregunta y registra la decisión.
- **Decisiones cerradas / riesgos**.

Para de preguntar cuando puedas responder sin suponer: qué ficheros cambian, cuál es el primer y último paso, cómo se verifica.

Si algo abre una caja de Pandora (multijugador, auth, anti-trampas), indícalo y propón dejarlo en su propia spec.

### Fase 3 — Escribir la spec

Con la información completa, escribe la spec entera siguiendo `template.md` (sin confirmación sección a sección). Solo si falta información, ve sección por sección.

Reglas de contenido:

- Valores reales: rutas, nombres de tipos (`<Game>Status/Stats/Callbacks/Game`, `create<Game>`), SQL de la migración, criterios verificables y booleanos.
- Los criterios de gameplay salen de la mecánica real del juego de referencia (puntos por acción, vidas, niveles), no genéricos.
- Pasos del plan que dejen el sistema funcional; el primero y el último explícitos.
- Los 8+ juegos que no cambian se declaran en criterios ("los otros juegos se comportan igual").
- Actualiza en los criterios los conteos (nº de tarjetas, chips por categoría, pestañas del Salón) leyendo el catálogo actual (`games` seed en `supabase/migrations/` + migraciones posteriores).
- Cada elemento fuera de alcance se lista explícitamente.

### Fase 4 — Guardar

1. Número = mayor prefijo existente en `specs/` + 1, con dos dígitos.
2. Slug: `juego-<id>` (ej. `07-juego-tetris.md`).
3. Escribe `specs/NN-juego-<id>.md` directamente, sin pedir permiso. Solo pregunta si ya existe.
4. Estado `Borrador` (o equivalente de las specs existentes). **Nunca** `Implementado`/`Aprobado` automático.
5. Verifica que cada `Depends on` existe en `specs/`.
6. Confirma: ruta, estado, modo (generalización o solo añadir), y "revisa y luego `/spec-impl-game NN-juego-<id>`". **Para aquí.**

## Reglas duras

- Nunca escribas código ni migraciones; solo el `.md` de la spec.
- No propongas implementar tras guardar.
- No tocar ni cambiar el comportamiento de los juegos con arena simulada.
- No abstraer más de lo que fija el contrato mínimo de `patron.md`.
- Id de juego siempre en minúsculas y estable: es la FK de `scores.game_id`.
- Antes de que la spec mande escribir código Next, debe incluir "leer `node_modules/next/dist/docs/`" (Client Components, `"use cache"`, `cacheTag`, `revalidateTag`, Server Actions, `cacheComponents`).
- Para la UI, la spec debe remitir al skill `frontend-design` (regla del proyecto).
