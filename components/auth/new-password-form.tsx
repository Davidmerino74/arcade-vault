"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { AUTH_ERRORS, authErrorMessage } from "@/lib/auth/messages";
import { PASSWORD_MIN } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/client";

export function NewPasswordForm() {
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
    const password = String(
      new FormData(e.currentTarget).get("password") ?? "",
    );
    setError(null);
    if (password.length < PASSWORD_MIN) return setError(AUTH_ERRORS.password);
    setBusy(true);
    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (!error) return router.replace("/biblioteca");
      setError(authErrorMessage(error.code));
    } catch {
      setError(AUTH_ERRORS.generic);
    }
    setBusy(false);
  };

  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        <div className="auth-header">
          <div className="mark"></div>
          <h2 className="neon-cyan">NUEVA CONTRASEÑA</h2>
        </div>
        <form ref={formRef} onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="new-pass">Contraseña nueva</label>
            <input
              id="new-pass"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              aria-describedby="new-pass-hint"
            />
            <span className="field-hint" id="new-pass-hint">
              Mínimo {PASSWORD_MIN} caracteres.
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
            {busy ? "GUARDANDO…" : "GUARDAR CONTRASEÑA"}
          </button>
        </form>
      </div>
    </div>
  );
}
