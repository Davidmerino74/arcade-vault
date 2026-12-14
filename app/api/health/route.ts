import { connection } from "next/server";
type HealthResponse =
  | { ok: true; supabase: "up" }
  | { ok: false; supabase: "down" | "misconfigured" };
function respond(body: HealthResponse) {
  return Response.json(body, { status: body.ok ? 200 : 503 });
}
export async function GET() {
  // Con cacheComponents evita que el resultado se prerenderice en el build.
  await connection();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    return respond({ ok: false, supabase: "misconfigured" });
  }
  try {
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      signal: AbortSignal.timeout(5000),
    });
    return respond(
      res.ok ? { ok: true, supabase: "up" } : { ok: false, supabase: "down" },
    );
  } catch {
    return respond({ ok: false, supabase: "down" });
  }
}
