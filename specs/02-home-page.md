# SPEC 02 — Home page (landing)

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-09
> **Objective:** Añadir la landing Home en `/` según `references/templates/home-about/` (hero, por qué, juegos, stats, actividad, precios, CTA final), mover la biblioteca a `/biblioteca` y actualizar nav y estilos.

## Por qué existe este spec

SPEC 01 dejó la biblioteca en `/`. La plantilla nueva (`references/templates/home-about/`) separa una landing (`Home`) de la biblioteca y añade el enlace "Inicio" al nav. Este spec reubica la biblioteca, incorpora la landing y sustituye el CSS por el de la plantilla nueva. La página "Acerca de" (`about.jsx`) queda fuera.

## Scope

**In:**

- Nueva ruta `/` con la landing Home: hero con siluetas flotantes, "¿Por qué Arcade Vault?", "Juegos disponibles ahora", stats, "Actividad en vivo" (últimas puntuaciones + top jugadores), "Precios" con FAQ y CTA final.
- Mover la biblioteca actual a `/biblioteca` (hero `av-hero` + `Library`, sin cambios de comportamiento).
- Datos mock tipados de Home en `lib/home.ts`.
- Nav: añadir "Inicio" (`/`), logo → `/`, "Biblioteca" → `/biblioteca`, activo por ruta; mismo cambio en el drawer móvil.
- Reemplazar `app/globals.css` por `references/templates/home-about/styles.css` (conservando `@import "tailwindcss"`, `@theme inline` y los ajustes hechos en SPEC 01).
- Actualizar enlaces que apuntaban a la biblioteca en `/`: "VOLVER AL VAULT" (detalle y reproductor), "VOLVER A LA BIBLIOTECA" (salón), submit y "JUGAR COMO INVITADO" de `/auth`.
- Botón "CREAR CUENTA" del hero → `/auth?tab=registro`; `/auth` abre la pestaña "CREAR CUENTA" cuando recibe ese parámetro.
- Botones "EXPLORAR JUEGOS", "VER TODOS LOS JUEGOS" e "INSERTAR MONEDA" → `/biblioteca`; "EMPEZAR GRATIS" → `/auth?tab=registro`; "VER SALÓN" → `/salon`; `MiniCard` → `/juegos/[id]`.

**Out of scope (para specs futuros):**

- Página "Acerca de" (`about.jsx`) y su enlace en el nav (se añade en su propio spec para no crear un 404).
- Animación de revelado al hacer scroll (`.reveal` / IntersectionObserver): las secciones se muestran siempre visibles.
- Datos reales de actividad, ranking, stats o número de juegos (todo mock estático).
- Autenticación real, estado de usuario, créditos reales (`CRÉDITOS · 03` sigue fijo).
- Persistencia (`localStorage`, cookies, BD, API).
- Tests automatizados.

## Data model

Datos estáticos y tipados, sin persistencia. Portados de `references/templates/home-about/home.jsx`. Reutiliza `GAMES` de `lib/games.ts` (SPEC 01).

```ts
// lib/home.ts
import type { AccentColor } from "@/lib/games";

export type FeatureIcon = "GAMEPAD" | "FREE" | "TROPHY" | "ROCKET";

export type Feature = { icon: FeatureIcon; title: string; desc: string; color: AccentColor };
export type HomeStat = { n: string; unit: string; sub: string };
export type RecentScore = { player: string; game: string; score: number; when: string; color: AccentColor };
export type TopPlayer = { rank: number; player: string; score: number };
export type FaqItem = { q: string; a: string };

export const FEATURES: Feature[];          // 4 elementos
export const HOME_STATS: HomeStat[];       // 3 elementos
export const RECENT_SCORES: RecentScore[]; // 7 elementos
export const TOP_PLAYERS: TopPlayer[];     // 5 elementos
export const PRICE_FEATURES: string[];     // 6 elementos de la lista del plan
export const FAQ: FaqItem[];               // 3 elementos
```

Convenciones:

- Textos y cifras idénticos a la plantilla; números con `toLocaleString("es-ES")`.
- La preview de juegos usa `GAMES.slice(0, 6)`.
- Los 8 SVG de siluetas y los 4 iconos de features se portan como componentes JSX (`FloatingSilhouettes`, `FeatureIconSvg`), no como datos.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a `cacheComponents`, `PageProps` y `useSearchParams` (que con `cacheComponents` exige `<Suspense>`; alternativa: leer `searchParams` en el Server Component de la página).

1. **Mover biblioteca.** Crear `app/biblioteca/page.tsx` con el contenido actual de `app/page.tsx` (hero + `Library`). Verificar: `/biblioteca` muestra lo que antes mostraba `/`.
2. **Estilos.** Reemplazar `app/globals.css` por `references/templates/home-about/styles.css`, conservando `@import "tailwindcss"`, `@theme inline` y los ajustes propios de SPEC 01. Verificar: `/biblioteca`, `/juegos/[id]`, `/salon` y `/auth` siguen viéndose igual.
3. **Nav.** En `components/nav.tsx`: añadir "Inicio" → `/`, logo → `/`, "Biblioteca" → `/biblioteca` (activa en `/biblioteca` y `/juegos/*`), "Inicio" activo solo en `/`; replicar en el drawer. Verificar: navegar entre enlaces y abrir/cerrar el drawer.
4. **Reapuntar enlaces.** Cambiar a `/biblioteca` los enlaces de volver en `app/juegos/[id]/page.tsx`, `components/game-player.tsx` y `components/hall-of-fame.tsx`, y los `router.push("/")` de `components/auth-form.tsx`. Verificar: cada botón aterriza en `/biblioteca`.
5. **Datos.** Crear `lib/home.ts` con tipos y constantes. Verificar: `npm run build` compila.
6. **Componentes de presentación de Home.** Crear `components/home/floating-silhouettes.tsx`, `components/home/feature-icon.tsx` y `components/home/mini-card.tsx` (`Link` a `/juegos/[id]`, usa `GameCover`). Server Components.
7. **Home (`/`).** Reescribir `app/page.tsx` como Server Component con todas las secciones, sin clases `.reveal`. Enlaces con `next/link`. "CREAR CUENTA" y "EMPEZAR GRATIS" → `/auth?tab=registro`. Verificar: `/` muestra las 6 secciones y el CTA final.
8. **Auth con tab inicial.** `app/auth/page.tsx` lee `searchParams.tab` y pasa `initialTab` (`"in" | "up"`, por defecto `"in"`) a `AuthForm`. Verificar: `/auth?tab=registro` abre "CREAR CUENTA".
9. **Limpieza.** Ejecutar `npm run lint` y `npm run build` sin errores; verificar visualmente `/` en escritorio y móvil contra `references/templates/home-about/arcade-vault-standalone.html`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/` renderiza la landing con hero (título en 3 líneas), las secciones `// 01`, `// 02`, `// 03`, `// 04`, el bloque de stats y el CTA final "¿LISTO PARA JUGAR?"; la consola del navegador no muestra errores.
- [ ] `/biblioteca` muestra las 8 tarjetas; escribir "rocas" deja 1 y el chip `SHOOTER` deja 2.
- [ ] El hero muestra 8 siluetas decorativas con `aria-hidden="true"`.
- [ ] La sección "Por qué" muestra 4 tarjetas, "Juegos disponibles ahora" muestra 6 mini-tarjetas y "Actividad en vivo" muestra 7 puntuaciones recientes y 5 top jugadores.
- [ ] Clic en una mini-tarjeta navega a `/juegos/<id>` del juego correcto.
- [ ] "EXPLORAR JUEGOS", "VER TODOS LOS JUEGOS" e "INSERTAR MONEDA" navegan a `/biblioteca`; "VER SALÓN →" navega a `/salon`.
- [ ] "CREAR CUENTA" y "EMPEZAR GRATIS" navegan a `/auth?tab=registro` y la pestaña "CREAR CUENTA" aparece activa con el campo de correo visible.
- [ ] `/auth` sin parámetro abre "INICIAR SESIÓN" con el campo de correo oculto.
- [ ] El nav muestra "Inicio", "Biblioteca" y "Salón de la Fama"; "Inicio" solo está resaltado en `/`; "Biblioteca" lo está en `/biblioteca` y `/juegos/*`; el nav no tiene enlace "Acerca de".
- [ ] El logo del nav lleva a `/`.
- [ ] Los botones "VOLVER AL VAULT" (detalle y reproductor), "VOLVER A LA BIBLIOTECA" (salón) y el submit / "JUGAR COMO INVITADO" de `/auth` llevan a `/biblioteca`.
- [ ] En ancho móvil aparece el botón hamburguesa y el drawer incluye "Inicio".
- [ ] Las secciones de Home son visibles sin hacer scroll previo (ninguna usa la clase `.reveal`).
- [ ] `/juegos/[id]`, `/juegos/[id]/jugar` y `/salon` se renderizan sin regresiones visuales respecto a SPEC 01.
- [ ] El código nuevo no usa `localStorage`, `sessionStorage` ni cookies.

## Decisions

- **Yes:** Home en `/` y biblioteca en `/biblioteca`. Igual que la plantilla; `/` es el destino natural de una landing.
- **No:** biblioteca embebida en Home o Home en `/home`. Se desvía de la plantilla y de la convención de rutas.
- **Yes:** About en un spec aparte. Es otra pantalla con su propio contenido; mantiene este spec acotado a Home.
- **Yes:** omitir el enlace "Acerca de" hasta que exista su spec. Evita un enlace que devuelva 404.
- **Yes:** datos de Home en `lib/home.ts`, tipados. Coherente con `lib/games.ts` y fácil de sustituir por datos reales.
- **No:** datos inline en los componentes (como la plantilla). Menos reutilizable.
- **Yes:** reemplazar `globals.css` completo con el `styles.css` nuevo. Decisión del usuario; la plantilla nueva es un superconjunto del CSS anterior.
- **No:** añadir solo las clases `home-*` al CSS existente. Descartado por el usuario.
- **No:** efecto reveal on scroll. Descartado por el usuario; se evita un client component y un `IntersectionObserver` solo por decoración.
- **Yes:** Home como Server Component sin interactividad; todo son `Link`. Solo `AuthForm` sigue siendo client.
- **Yes:** "CREAR CUENTA" → `/auth?tab=registro` con tab inicial. Decisión del usuario; el CTA debe aterrizar en el registro.
- **Yes:** nav con "Inicio" y logo → `/`. Decisión del usuario.

## Risks

| Riesgo                                                                                                            | Mitigación                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Reemplazar `globals.css` pierde ajustes de SPEC 01 (tokens `@theme inline`, fuentes `--pixel` / `--mono`) | Comparar con `git diff` antes de reemplazar y conservar el bloque Tailwind y las variables de fuente de `next/font`. |
| `useSearchParams` rompe el build con `cacheComponents` sin `<Suspense>`                                     | Leer `searchParams` en el Server Component de `app/auth/page.tsx` y pasar `initialTab` por props.                  |
| Quedan enlaces a `/` pensados para la biblioteca                                                                | Buscar con `grep` `href="/"` y `push("/")` en `app/` y `components/` y revisar cada uno.                       |
| Las clases `.reveal` del CSS nuevo dejan secciones en `opacity: 0` si se copian por error                     | No usar `.reveal` en el JSX de Home; criterio de aceptación específico.                                              |
| Valor de `tab` inválido en la URL                                                                              | Cualquier valor distinto de `registro` abre la pestaña "INICIAR SESIÓN".                                             |

## What is **not** in this spec

- Página "Acerca de" ni su enlace en el nav.
- Animación reveal on scroll.
- Datos reales de actividad, ranking o stats.
- Login, sesión, créditos reales.
- Persistencia de cualquier tipo.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
