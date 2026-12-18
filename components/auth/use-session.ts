"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Session =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "user"; userId: string; username: string | null };

/** Sesión leída en el navegador: el layout sigue siendo estático. */
export function useSession(): Session {
  const pathname = usePathname();
  // undefined = todavía no se sabe
  const [userId, setUserId] = useState<string | null>();
  const [profile, setProfile] = useState<{
    id: string;
    username: string | null;
  }>();
  const hasName = profile?.id === userId && !!profile?.username;

  useEffect(() => {
    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch {
      // Sin variables de entorno el portal sigue funcionando como invitado.
      const t = setTimeout(() => setUserId(null));
      return () => clearTimeout(t);
    }
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setUserId(session?.user.id ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  // Sin nombre se vuelve a mirar al cambiar de ruta (se elige en /auth/nombre).
  useEffect(() => {
    if (!userId || hasName) return;
    let active = true;
    createClient()
      .from("profiles")
      .select("username")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (active)
          setProfile({ id: userId, username: data?.username ?? null });
      });
    return () => {
      active = false;
    };
  }, [userId, hasName, pathname]);

  if (userId === null) return { status: "guest" };
  if (userId === undefined || profile?.id !== userId)
    return { status: "loading" };
  return { status: "user", userId, username: profile.username };
}
