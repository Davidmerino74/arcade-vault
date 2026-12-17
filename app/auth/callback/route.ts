import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/safe-next";
import { createClient } from "@/lib/supabase/server";
/** Vuelta de OAuth, confirmación de email y recuperación (PKCE). */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  const fail = NextResponse.redirect(new URL("/auth?error=enlace", origin));
  if (!code) return fail;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail;
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", data.user.id)
    .maybeSingle();
  // Sin perfil: elegir nombre y seguir después hacia `next`.
  const target =
    profile || profileError
      ? next
      : `/auth/nombre?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(new URL(target, origin));
}
