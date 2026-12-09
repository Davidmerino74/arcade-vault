# SPEC 01 — Portal visual retro (UI completa sin juegos)

> **Status:** Implementado
> **Depends on:** Ninguna
> **Date:** 2026-12-09
> **Objective:** Portar a Next.js (App Router) la plantilla visual de `references/templates/` — biblioteca, detalle, reproductor, auth y Salón de la Fama — con datos mock y sin implementar ningún juego.

## Por qué existe este spec

La plantilla de `references/templates/` es un prototipo React 18 con Babel en el navegador, navegación por estado + hash y `localStorage`. No sirve tal cual en Next 16. Este spec fija cómo se traduce a rutas reales, CSS global y componentes, para que los specs futuros (juegos, auth real, puntuaciones reales) se apoyen en una base visual ya hecha.

## Scope

**In:**

- Tokens de diseño (colores, fuentes) y estilos de la plantilla portados a `app/globals.css`.
- Fuentes `Press Start 2P` y `JetBrains Mono` con `next/font/google`.
- Capas de fondo `av-bg` y `av-noise` en el root layout, `lang="es"`.
- Navbar (con menú móvil), footer.
- Cinco rutas: `/`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/auth`, `/salon`.
- Datos mock en `lib/games.ts` (`GAMES`, `CATS`, `seededScores`).
- Interactividad local sin persistencia:
  - Biblioteca: búsqueda por nombre y chips de categoría.
  - Tarjetas: tilt 3D al pasar el ratón.
  - Navbar: drawer hamburguesa.
  - Salón: tabs por juego que regeneran podio y tabla mock.
  - Reproductor: PAUSA/REANUDAR, FIN, modal "Fin del juego" con "Guardar puntuación" y puntuación simulada con `setInterval`.
- Auth: formulario con tabs "Iniciar sesión" / "Crear cuenta".

**Out of scope (para specs futuros):**

- Implementación de cualquier juego (la arena del reproductor es decorativa).
- Autenticación real, sesión de usuario, OAuth Google/GitHub (botones decorativos).
- Persistencia de usuario o puntuaciones (`localStorage`, base de datos, API).
- Bloque "tu mejor marca" del Salón (requiere usuario).
- Créditos reales (el contador `CRÉDITOS · 03` es texto fijo).
- Tests automatizados (no hay runner configurado).
- i18n: la UI queda solo en español.

## Data model

Datos estáticos y tipados, sin persistencia. Portados de `references/templates/data.jsx`.

```ts
// lib/games.ts
export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type AccentColor = "cyan" | "magenta" | "yellow" | "green";

export type Game = {
  id: string;        // slug de URL: "bloque-buster", "caida", ...
  title: string;
  short: string;     // descripción de tarjeta
  long: string;      // descripción de detalle
  cat: Category;
  cover: string;     // clase CSS: "cover-bricks", "cover-tetro", ...
  color: AccentColor;
  best: number;
  plays: string;     // ya formateado: "12.4K"
};

export type ScoreRow = { rank: number; name: string; score: number; date: string };

export const GAMES: Game[];                       // 8 juegos, idénticos a la plantilla
export const CATS: ["TODOS", ...Category[]];
export function seededScores(seed: number, count?: number): ScoreRow[]; // determinista
```

Convenciones:

- `seededScores` es determinista (mismo seed, mismo resultado) para que server y client rendericen igual.
- Seeds como en la plantilla: detalle `id.length * 17 + 3` (10 filas), salón `id.length * 23 + 7` (12 filas).
- Números con `toLocaleString("es-ES")`.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a `cacheComponents`, `next/font`, `PageProps`/`LayoutProps` y `generateStaticParams`.

1. **Datos mock.** Crear `lib/games.ts` con los tipos, `GAMES`, `CATS` y `seededScores` portados de `data.jsx`. Verificar: `npm run build` compila.
2. **Tokens y estilos base.** Reemplazar el contenido de `app/globals.css` por el CSS de `references/templates/styles.css` (variables `--bg`, `--cyan`, etc., clases `av-*`, `cover-*`, animaciones), manteniendo `@import "tailwindcss"` y mapeando colores/fuentes en `@theme inline`. Verificar: `npm run dev` arranca sin errores de CSS.
3. **Root layout.** En `app/layout.tsx`: `lang="es"`, fuentes con `next/font/google` expuestas como `--pixel` y `--mono`, divs `av-bg` y `av-noise`, metadata "Arcade Vault · Portal Retro". Verificar: la página por defecto muestra el fondo neón y la tipografía.
4. **Navbar y footer.** Crear `components/nav.tsx` (client: `usePathname` para el enlace activo, drawer móvil) y `components/footer.tsx`; montarlos en el layout con `<main className="av-main">`. "Biblioteca" activo en `/` y `/juegos/*`. Botón "Iniciar Sesión" enlaza a `/auth`. Verificar: navegar entre enlaces (aún 404 en rutas sin crear) y abrir/cerrar el drawer.
5. **Biblioteca (`/`).** Crear `components/game-card.tsx` (client, tilt) y `components/library.tsx` (client, búsqueda + chips + estado vacío "NO HAY RESULTADOS"), más `components/game-cover.tsx` (div `cover-bg` + clase). `app/page.tsx` renderiza hero + `Library`. Tarjeta y botón JUGAR enlazan a `/juegos/[id]`.
6. **Detalle (`/juegos/[id]`).** Crear `app/juegos/[id]/page.tsx` con `generateStaticParams` y `notFound()` si el id no existe. Mostrar portada, tags, descripción, stat-strip, leaderboard mock (10 filas) y botones "JUGAR AHORA" (→ `/juegos/[id]/jugar`) y "VOLVER AL VAULT" (→ `/`).
7. **Reproductor (`/juegos/[id]/jugar`).** Crear `components/game-player.tsx` (client) y `app/juegos/[id]/jugar/page.tsx`. HUD (jugador `INVITADO`, puntuación, vidas, nivel), arena decorativa CRT, PAUSA/REANUDAR, FIN, SALIR (→ detalle), modal con input de iniciales (máx. 10, mayúsculas), "GUARDAR PUNTUACIÓN" (solo muestra el mensaje `PUNTUACIÓN GUARDADA_`, no guarda), "JUGAR DE NUEVO" y "VOLVER AL VAULT". Limpiar el `setInterval` al desmontar y al pausar/terminar.
8. **Salón de la Fama (`/salon`).** Crear `components/hall-of-fame.tsx` (client, tabs por juego) y `app/salon/page.tsx`. Podio top 3, tabla de 12 filas con animación escalonada, botón "VOLVER A LA BIBLIOTECA". Sin bloque "tu mejor marca".
9. **Auth (`/auth`).** Crear `components/auth-form.tsx` (client, tabs in/up, campo email solo en "up") y `app/auth/page.tsx`. Submit y "JUGAR COMO INVITADO" hacen `router.push("/")`. Botones Google/GitHub no hacen nada.
10. **Limpieza.** Eliminar restos del scaffold de Create Next App que ya no se usen y ejecutar `npm run lint` y `npm run build` sin errores.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] Existen las rutas `/`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/auth` y `/salon`, y cada una renderiza sin errores en la consola del navegador.
- [ ] `/juegos/no-existe` y `/juegos/no-existe/jugar` devuelven 404.
- [ ] La biblioteca muestra 8 tarjetas; escribir "rocas" deja 1; el chip `SHOOTER` deja 2; una búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
- [ ] Hacer clic en una tarjeta o en JUGAR navega a `/juegos/<id>` del juego correcto.
- [ ] El detalle muestra el título, la descripción larga, "Partidas", "Mejor global" y 10 filas de leaderboard; recargar la página muestra exactamente las mismas filas.
- [ ] El botón "JUGAR AHORA" lleva a `/juegos/<id>/jugar`.
- [ ] En el reproductor la puntuación aumenta sola; PAUSA la detiene y muestra "EN PAUSA"; REANUDAR la reanuda.
- [ ] FIN abre el modal con la puntuación final; "GUARDAR PUNTUACIÓN" muestra `PUNTUACIÓN GUARDADA_` y no escribe nada en `localStorage`.
- [ ] "JUGAR DE NUEVO" reinicia puntuación, vidas (3) y nivel (1) y cierra el modal.
- [ ] El Salón muestra 8 tabs; cambiar de tab cambia el podio y la tabla; la tabla tiene 12 filas.
- [ ] En `/auth` la pestaña "CREAR CUENTA" muestra el campo de correo y "INICIAR SESIÓN" lo oculta; enviar el formulario redirige a `/`.
- [ ] El nav muestra "Iniciar Sesión" en todas las rutas y el enlace activo se resalta según la ruta.
- [ ] En ancho móvil (< breakpoint de la plantilla) aparece el botón hamburguesa y abre/cierra el drawer.
- [ ] Las fuentes `Press Start 2P` y `JetBrains Mono` se sirven vía `next/font` (sin `<link>` a Google Fonts en el HTML).
- [ ] El código no usa `localStorage`, `sessionStorage` ni cookies.

## Decisions

- **Yes:** un solo spec para las 5 pantallas. El usuario lo prefirió; es solo UI portada de una plantilla existente.
- **Yes:** rutas reales de App Router (`/juegos/[id]`, `/juegos/[id]/jugar`) en vez de estado + hash. Es lo idiomático y permite enlaces compartibles.
- **No:** copiar el router por estado de la plantilla. Pierde SSR, enlaces y sentido de App Router.
- **Yes:** CSS global portado a `app/globals.css` con tokens en `@theme inline`. Fidelidad visual máxima con menos riesgo que reescribir ~950 líneas.
- **No:** reescribir con utilidades Tailwind o CSS Modules. Más trabajo y riesgo de divergir del diseño.
- **Yes:** `next/font/google` para fuentes y capas de fondo en el root layout. Self-hosting y sin warning de lint.
- **Yes:** `components/` y `lib/` en la raíz del repo (alias `@/*`). Elección del usuario.
- **Yes:** todo mock, sin persistencia. La plantilla usaba `localStorage` (`av_user`, `av_scores`); se descarta para no fijar un modelo de datos que luego será real.
- **Yes:** nav siempre en estado "Iniciar Sesión"; jugador `INVITADO` en el reproductor. Sin estado de usuario.
- **No:** estado de usuario en memoria (Context). Se perdería al recargar y no aporta valor visual.
- **Yes:** páginas como Server Components; solo los componentes con estado o eventos son `"use client"` (nav, library, game-card, game-player, hall-of-fame, auth-form).
- **Yes:** `generateStaticParams` con los ids de `GAMES` en las rutas dinámicas, por compatibilidad con `cacheComponents`.

## Risks

| Riesgo                                                                                              | Mitigación                                                                                                       |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Next 16 difiere del conocimiento previo (`params` asíncrono, `cacheComponents`, `PageProps`) | Leer `node_modules/next/dist/docs/` antes del paso 1 y usar los tipos globales `PageProps<"/juegos/[id]">`.   |
| `cacheComponents` falla el build al acceder a datos dinámicos fuera de `<Suspense>`            | Los datos son estáticos y las rutas usan `generateStaticParams`; si falla, envolver en `<Suspense>`.         |
| Hydration mismatch por `Math.random()` o fechas en el reproductor                                 | La puntuación simulada solo se genera dentro de `useEffect`; `seededScores` es determinista.                 |
| El CSS de la plantilla choca con los estilos base de Tailwind v4 (preflight)                        | Revisar visualmente cada pantalla contra `references/templates/Arcade Vault.html` y ajustar en `globals.css`. |
| `globals.css` único muy grande                                                                   | Aceptado en este spec; dividirlo por sección puede ser un refactor posterior.                                    |

## What is **not** in this spec

- Ningún juego jugable (ni siquiera uno).
- Login, registro o sesión reales; OAuth.
- Guardado de puntuaciones o ranking real.
- "Tu mejor marca" en el Salón.
- Créditos reales.
- Tests automatizados.
- Internacionalización.

Cada uno de esos puntos, si se aborda, va en su propio spec.
