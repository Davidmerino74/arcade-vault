const BASE = "http://interno.invalid";
/** Devuelve `next` solo si es una ruta relativa interna; si no, `fallback`. */
export function safeNext(next: string | null, fallback = "/biblioteca") {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  // Cubre variantes como "/\evil.com", que el navegador trata como "//".
  const url = new URL(next, BASE);
  if (url.origin !== BASE) return fallback;
  return url.pathname + url.search + url.hash;
}
