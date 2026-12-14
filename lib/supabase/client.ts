import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
/** Cliente para Client Components. */
export function createClient() {
  // Acceso estático: Next solo sustituye NEXT_PUBLIC_* si se escriben literales.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ver .env.template).",
    );
  }
  return createBrowserClient<Database>(url, key);
}
