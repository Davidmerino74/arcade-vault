import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
/**
 * Cliente sin cookies ni sesión, para lecturas públicas dentro de funciones
 * con "use cache" (donde cookies() no está permitido).
 */
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ver .env.template).",
    );
  }
  return createSupabaseClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
