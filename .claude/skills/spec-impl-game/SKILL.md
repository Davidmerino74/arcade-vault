---
name: spec-impl-game
description: Implementa una spec de juego aprobada (mismo flujo que /spec-impl) y al terminar lanza, en serie, skin-designer, mobile-porter y game-performance-booster sobre ese juego.
disable-model-invocation: true
argument-hint: <NN-juego-id>
allowed-tools: Read, Glob, Grep, Edit, Write, AskUserQuestion, Agent, Bash(git status:*), Bash(git branch:*), Bash(git checkout:*), Bash(git log:*), Bash(git diff:*), Bash(git stash:*), Bash(git add:*), Bash(git commit:*), Bash(git show:*), Bash(cat:*), Bash(ls:*), Bash(grep:*)
---

# /spec-impl-game — Implementar un juego + skins + revisión móvil + rendimiento

## Session context

Current repository state:
!`git status --short`

Current branch:
!`git branch --show-current`

Specs available in this folder:
!`ls specs/ 2>/dev/null || echo "The specs/ folder does not exist"`

Workflow config:
!`cat specs/.spec-config.yml 2>/dev/null || echo "No config file — defaults apply: AutoCreateBranch: true, AutoCommitSteps: false"`

Juegos en `GAME_REGISTRY`:
!`cat lib/games/registry.ts 2>/dev/null || echo "No existe lib/games/registry.ts"`

---

## Instrucciones

El argumento recibido es: `$ARGUMENTS`

Responde en el idioma del usuario (español por defecto en este repo).

### Fase 0 — Flujo base

Lee `.claude/skills/spec-impl/SKILL.md` y sigue sus **Fases 1–4 al pie de la letra**, con el argumento y el contexto de sesión de arriba. Todas sus reglas y bloqueos aplican igual: estado "Aprobado", working tree, rama `spec-NN-slug`, `AutoCreateBranch`, `AutoCommitSteps`, pausas tras cada paso. Si el fichero no existe, para y avisa.

**Comprobación extra al terminar su Fase 1:** la spec debe ser de un juego (`NN-juego-<id>.md`). Extrae `<id>`. Si no lo es, di que use `/spec-impl` y para: ni rama ni código.

### Fase 5 — Post-implementación (automática)

Solo cuando **todos** los pasos del plan estén implementados y el usuario haya confirmado la revisión del último. Muestra el mensaje final de spec-impl y continúa sin pedir permiso.

1. Comprueba que `<id>` está en `GAME_REGISTRY` (lee el fichero de nuevo). Si no está, para y avisa. Si el id del registry difiere del slug de la spec, usa el que fije la spec.
2. Lanza el agente `skin-designer` (tool `Agent`, `subagent_type: "skin-designer"`). Prompt: el `<id>` del juego, y que se acaba de implementar con la spec `specs/NN-juego-<id>.md`. **Espera su resultado.**
3. Resume su informe. Si lint/build fallan, o no marcó las skins con `✅` en `references/game-with-themes.md`, pregunta con `AskUserQuestion`: continuar con `mobile-porter` o parar.
4. Lanza el agente `mobile-porter` (`subagent_type: "mobile-porter"`). Prompt: revisar `/juegos/<id>/jugar` y `/juegos/<id>`, incluido el selector de skins. **Espera su resultado.**
5. Lanza el agente `game-performance-booster` (`subagent_type: "game-performance-booster"`). Prompt: el `<id>` del juego. **Espera su resultado.**
6. Resumen final, conciso:
   - Rama activa.
   - Fila del juego en `references/game-with-themes.md`.
   - Tabla ruta × viewport de `mobile-porter`.
   - Tabla de métricas de `game-performance-booster` (antes → después).
   - Pendientes (revisión visual, teléfono real).
   - Recordatorio: verificar criterios de aceptación, pasar la spec a "Implementado" y hacer commit.

## Base de datos

Todo cambio en la BD (filas de `games`, políticas, columnas) = fichero en `supabase/migrations/` + `npm run db:push` + `npm run db:types`. Nunca `apply_migration` ni SQL de escritura por MCP (lo bloquea el hook `db-migrations-guard`).

## Reglas de los agentes

- **Nunca en paralelo ni en segundo plano:** `mobile-porter` empieza solo cuando `skin-designer` ha terminado, y `game-performance-booster` solo cuando `mobile-porter` ha terminado.
- No lances ninguno si la implementación se interrumpe, queda a medias o hay una ambigüedad sin resolver.
- Con `AutoCommitSteps: true`, los cambios de los agentes no se commitean solos: el usuario decide.
