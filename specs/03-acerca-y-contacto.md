# SPEC 03 — Página Acerca de y contacto por correo

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-12-10
> **Objective:** Añadir la página `/acerca` idéntica a `references/templates/home-about/about.jsx`, con un formulario de contacto que envía el mensaje al equipo por correo mediante Resend.

## Por qué existe este spec

SPEC 02 dejó fuera la página "Acerca de" y su enlace en el nav para no crear un 404. La plantilla incluye un formulario de contacto que solo simula el envío. Este spec porta la página y conecta el formulario a un envío real con Resend desde el servidor.

## Scope

**In:**

- Ruta `/acerca` con: hero (kicker, título, misión, 3 highlights con iconos pixel), divisor de píxeles animado y sección de contacto (intro, tips, formulario).
- Textos, clases CSS e iconos idénticos a la plantilla. El CSS ya está en `app/globals.css` (SPEC 02).
- Formulario cliente con campos NOMBRE, CORREO ELECTRÓNICO, MENSAJE; animación `shake` si algún campo está vacío.
- Server Action que valida y envía el correo con el SDK `resend`.
- Estados: formulario, enviando (botón deshabilitado), éxito (terminal `terminal-success` con el nombre), error (línea de error sobre el botón, conserva lo escrito).
- "ENVIAR OTRO MENSAJE" vuelve al formulario vacío.
- Honeypot anti-spam.
- Enlace "Acerca de" en el nav y en el drawer móvil, activo en `/acerca`.
- Variables de entorno documentadas en `.env.template`.

**Out of scope (para specs futuros):**

- Animación reveal on scroll (`.reveal`): secciones siempre visibles, como en SPEC 02.
- Correo de confirmación al usuario (requiere dominio verificado).
- Plantillas HTML / React Email.
- Rate limiting, CAPTCHA.
- Guardar mensajes en BD o panel de administración.
- Tests automatizados.

## Data model

```ts
// lib/contact.ts
export type ContactInput = { name: string; email: string; msg: string };

export type ContactState =
  | { status: "idle" }
  | { status: "success"; name: string }
  | { status: "error"; message: string; fields: ContactInput };

export const CONTACT_LIMITS = { name: 80, email: 254, msg: 2000 } as const;
```

Variables de entorno (servidor, nunca `NEXT_PUBLIC_`):

```bash
RESEND_API_KEY=re_xxx
CONTACT_TO_EMAIL=equipo@ejemplo.com
CONTACT_FROM_EMAIL="Arcade Vault <onboarding@resend.dev>"   # opcional; valor por defecto
```

Correo enviado:

- `from`: `CONTACT_FROM_EMAIL` o `Arcade Vault <onboarding@resend.dev>`.
- `to`: `CONTACT_TO_EMAIL`.
- `replyTo`: correo del usuario.
- `subject`: `[Arcade Vault] Contacto de {nombre}`.
- `text`: nombre, correo y mensaje en texto plano.

Honeypot: campo `website` oculto (`aria-hidden`, `tabIndex={-1}`, `autoComplete="off"`). Si llega relleno, se devuelve `success` sin enviar.

Validación servidor: los tres campos con `trim()` no vacíos; email con regex simple; longitudes según `CONTACT_LIMITS`.

## Implementation plan

Antes de empezar: leer en `node_modules/next/dist/docs/` lo relativo a Server Actions / `useActionState`, formularios y variables de entorno.

1. **Dependencia y entorno.** `npm install resend`. Crear `.env.template` con las tres variables (sin valores reales) y añadir `!.env.template` a `.gitignore`, porque `.env*` lo ignoraría. `.env.local` ya existe: no sobrescribirlo. Verificar: `npm run build` compila.
2. **Tipos y validación.** Crear `lib/contact.ts` con tipos, `CONTACT_LIMITS` y una función pura `validateContact(input)` que devuelve mensaje de error o `null`.
3. **Server Action.** Crear `app/acerca/actions.ts` (`"use server"`) con `sendContact(prev, formData): Promise<ContactState>`: honeypot → validación → comprueba `RESEND_API_KEY` y `CONTACT_TO_EMAIL` → `resend.emails.send(...)`. Errores de Resend o env ausente → `status: "error"` con mensaje genérico y log en servidor. Nunca expone la API key.
4. **Iconos.** Crear `components/about/highlight-icon.tsx` con los 3 SVG (`HEART`, `BROWSER`, `PLANT`) portados de la plantilla.
5. **Formulario.** Crear `components/about/contact-form.tsx` (`"use client"`) con `useActionState(sendContact)`: inputs controlados, `shake` en cliente si hay vacíos (no llama a la acción), botón deshabilitado con `isPending`, honeypot, línea de error, terminal de éxito y "ENVIAR OTRO MENSAJE".
6. **Página.** Crear `app/acerca/page.tsx` (Server Component) con hero, highlights, divisor de 24 píxeles y sección de contacto que incluye `ContactForm`. Sin clase `.reveal`. `metadata` con título "Acerca de".
7. **Nav.** En `components/nav.tsx` añadir "Acerca de" → `/acerca` tras "Salón de la Fama", en barra y drawer; activo si `pathname.startsWith("/acerca")`.
8. **Limpieza.** `npm run lint` y `npm run build` sin errores; comparar `/acerca` con `references/templates/home-about/arcade-vault-standalone.html` en escritorio y móvil.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/acerca` muestra "ACERCA DE ARCADE VAULT", el párrafo de misión, 3 highlights (magenta, cian, verde) con icono, el divisor de 24 píxeles y la sección "CONTÁCTANOS" con 3 tips.
- [ ] Ninguna sección de `/acerca` usa la clase `.reveal`; todas son visibles sin scroll previo.
- [ ] Enviar con algún campo vacío aplica `shake` al formulario y no ejecuta la Server Action (sin petición en la pestaña Network).
- [ ] Con env válidas, enviar el formulario muestra la terminal con "MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {NOMBRE}." y el correo llega a `CONTACT_TO_EMAIL` con asunto `[Arcade Vault] Contacto de {nombre}` y `replyTo` = correo del usuario.
- [ ] Durante el envío el botón está deshabilitado.
- [ ] Sin `RESEND_API_KEY`, el envío muestra la línea de error y conserva los valores escritos.
- [ ] Un correo con formato inválido o un mensaje de más de 2000 caracteres devuelve error de validación del servidor sin llamar a Resend.
- [ ] Con el honeypot relleno se muestra éxito y no se envía correo.
- [ ] "ENVIAR OTRO MENSAJE" muestra el formulario vacío.
- [ ] El nav y el drawer muestran "Acerca de"; solo está resaltado en `/acerca`.
- [ ] `RESEND_API_KEY` no aparece en el bundle del cliente (buscar el valor de la clave en `.next/static` no da coincidencias).
- [ ] `.env.template` existe con las 3 variables y está versionado; `.env.local` sigue ignorado por git.

## Decisions

- **Yes:** Server Action + `useActionState`. Idiomático en Next 16; sin endpoint público adicional.
- **No:** Route Handler `/api/contacto`. Más código sin beneficio actual.
- **Yes:** destinatario y remitente por variables de entorno; `replyTo` = usuario. Permite cambiar destino sin tocar código.
- **Yes:** remitente por defecto `onboarding@resend.dev`. Funciona sin dominio verificado.
- **No:** correo de confirmación al usuario. Requiere dominio verificado.
- **Yes:** validación manual sin librerías. Tres campos no justifican `zod`.
- **Yes:** texto plano. Suficiente para un correo interno.
- **No:** React Email. Dependencia extra sin necesidad.
- **Yes:** honeypot. Anti-spam sin dependencias ni fricción.
- **No:** rate limit en memoria. Poco fiable en serverless.
- **Yes:** error como línea sobre el botón conservando lo escrito. El usuario reintenta sin perder el mensaje.
- **Yes:** ruta `/acerca`. Coherente con `/biblioteca` y `/salon`.
- **No:** reveal on scroll. Igual que SPEC 02.

## Risks

| Riesgo                                                                              | Mitigación                                                                                        |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Con `onboarding@resend.dev`, Resend solo entrega a la cuenta dueña de la API key | `CONTACT_TO_EMAIL` debe ser ese correo hasta verificar dominio; documentado en `.env.template`. |
| Env ausentes en producción                                                         | La acción devuelve error controlado y lo registra en servidor; la página no rompe.               |
| Fuga de la API key al cliente                                                       | Solo se lee en `actions.ts` (`"use server"`); criterio de aceptación con `grep`.            |
| Inyección de cabeceras vía nombre en el asunto                                    | Eliminar saltos de línea del nombre y limitar a 80 caracteres.                                    |
| `cacheComponents` y acción con lectura de env                                    | Página estática; la env solo se lee dentro de la acción en tiempo de petición.                 |

## What is **not** in this spec

- Animación reveal on scroll.
- Correo de confirmación al usuario.
- Plantillas HTML / React Email.
- Rate limiting o CAPTCHA.
- Persistencia de mensajes o panel admin.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
