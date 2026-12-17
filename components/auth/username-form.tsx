"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { AUTH_ERRORS } from "@/lib/auth/messages";
import { isValidUsername, normalizeUsername } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/client";

export function UsernameForm({ next }: { next: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Con cacheComponents la página se conserva oculta: al salir se limpia.
  useLayoutEffect(() => {
    const form = formRef;
    return () => {
      form.current?.reset();
      setError(null);
      setBusy(false);
    };
  }, []);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const username = normalizeUsername(
      String(new FormData(e.currentTarget).get("username") ?? ""),
    );
    setError(null);
    if (!isValidUsername(username)) return setError(AUTH_ERRORS.username);
    setBusy(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getClaims();
      if (!data?.claims) return router.replace("/auth");
      const { error } = await supabase
        .from("profiles")
        .insert({ id: data.claims.sub, username });
      if (!error) return router.replace(next);
      if (error.code === "23505") {
        // Nombre ocupado, o esta cuenta ya tenía perfil (otra pestaña).
        const { data: own } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", data.claims.sub)
          .maybeSingle();
        if (own) return router.replace(next);
        setError(AUTH_ERRORS.taken);
      } else setError(AUTH_ERRORS.generic);
      setBusy(false);
    } catch {
      setError(AUTH_ERRORS.generic);
      setBusy(false);
    }
  };

  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        <div className="auth-header">
          <div className="mark"></div>
          <h2 className="neon-cyan">ELIGE TU NOMBRE</h2>
        </div>
        <form ref={formRef} onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="player-name">Nombre de jugador</label>
            <input
              id="player-name"
              name="username"
              placeholder="PX_KAI"
              autoComplete="username"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={12}
              style={{ textTransform: "uppercase" }}
              aria-describedby="player-name-hint"
            />
            <span className="field-hint" id="player-name-hint">
              Firmará tus puntuaciones. 3-12 caracteres: letras, números y _. No
              se puede cambiar.
            </span>
          </div>
          {error && (
            <p className="form-error" role="alert">
              ▸ {error}
            </p>
          )}
          <button
            className="btn lg"
            type="submit"
            disabled={busy}
            style={{ width: "100%", marginTop: 8 }}
          >
            {busy ? "GUARDANDO…" : "GUARDAR NOMBRE"}
          </button>
        </form>
      </div>
    </div>
  );
}
