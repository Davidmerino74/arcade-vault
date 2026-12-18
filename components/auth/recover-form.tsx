"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { AUTH_ERRORS, authErrorMessage } from "@/lib/auth/messages";
import { isValidEmail } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/client";

export function RecoverForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  // Con cacheComponents la página se conserva oculta: al salir se limpia.
  useLayoutEffect(() => {
    const form = formRef;
    return () => {
      form.current?.reset();
      setError(null);
      setBusy(false);
      setSentTo(null);
    };
  }, []);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const email = String(
      new FormData(e.currentTarget).get("email") ?? "",
    ).trim();
    setError(null);
    if (!isValidEmail(email)) return setError(AUTH_ERRORS.email);
    setBusy(true);
    try {
      const next = encodeURIComponent("/auth/nueva-contrasena");
      // Exista o no el email, Supabase responde igual.
      const { error } = await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=${next}`,
      });
      if (error) setError(authErrorMessage(error.code));
      else setSentTo(email);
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
          <h2 className="neon-cyan">RECUPERAR ACCESO</h2>
        </div>
        {sentTo ? (
          <div className="auth-notice" role="status">
            <h3>REVISA TU CORREO</h3>
            <p>
              Si {sentTo} tiene una cuenta, recibirá un enlace para fijar una
              contraseña nueva. Ábrelo en este mismo navegador.
            </p>
            <Link href="/auth" className="btn">
              VOLVER A INICIAR SESIÓN
            </Link>
          </div>
        ) : (
          <form ref={formRef} onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="recover-email">Correo electrónico</label>
              <input
                id="recover-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="jugador@vault.gg"
              />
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
              style={{ width: "100%", margin: "8px 0 14px" }}
            >
              {busy ? "ENVIANDO…" : "ENVIAR ENLACE"}
            </button>
            <Link href="/auth" className="auth-link">
              VOLVER A INICIAR SESIÓN
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
