import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./database.types";
const GUEST_ONLY_PATHS = new Set(["/auth/recuperar"]);
/** `/juegos/<id>/jugar`: solo usuarios registrados. */
const PLAY_PATH = /^\/juegos\/[^/]+\/jugar\/?$/;
/** Refresca la sesión y reescribe las cookies en la petición y la respuesta. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // Una respuesta con cookies de sesión no debe cachearse.
        Object.entries(headers).forEach(([header, value]) =>
          response.headers.set(header, value),
        );
      },
    },
  });
  // No poner código entre createServerClient y getClaims: aquí se refresca.
  const { data } = await supabase.auth.getClaims();
  // Con sesión iniciada, /auth/recuperar no tiene sentido: a la biblioteca. (/auth ya redirige en su página, respetando /auth/nombre.)
  // (/auth/callback, /auth/nombre y /auth/nueva-contrasena necesitan sesión y se dejan pasar.)
  const { pathname } = request.nextUrl;
  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    // Conserva las cookies de sesión refrescadas.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };
  if (data?.claims && GUEST_ONLY_PATHS.has(pathname.replace(/\/$/, ""))) {
    return redirectTo("/biblioteca");
  }
  // Jugar exige sesión (también cubre las server actions, que van a esta ruta).
  if (!data?.claims && PLAY_PATH.test(pathname)) {
    return redirectTo("/auth");
  }
  return response;
}
