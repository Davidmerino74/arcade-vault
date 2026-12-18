"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AUTH_ERRORS, authErrorMessage } from "@/lib/auth/messages";
import {
  isStrongPassword,
  isValidEmail,
  isValidUsername,
  normalizeUsername,
  PASSWORD_HINT,
} from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/client";
type Tab = "in" | "up";
export function AuthForm({
  initialTab = "in",
  initialError = null,
}: {
  initialTab?: Tab;
  initialError?: string | null;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  // Con cacheComponents la página se conserva oculta: al salir se limpia.
  useLayoutEffect(() => {
    const form = formRef;
    return () => {
      form.current?.reset();
      setBusy(false);
      setSentTo(null);
    };
  }, []);
  // Al volver atrás desde Google/GitHub el navegador restaura la página tal cual.
  useEffect(() => {
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) setBusy(false);
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  const signInWith = async (provider: "google" | "github") => {
    setError(null);
    setBusy(true);
    try {
      // Redirige al proveedor; vuelve por /auth/callback.
      const { error } = await createClient().auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (!error) return;
      setError(authErrorMessage(error.code));
    } catch {
      setError(AUTH_ERRORS.generic);
    }
    setBusy(false);
  };
  const changeTab = (next: Tab) => {
    setTab(next);
    setError(null);
    setSentTo(null);
  };
  const signIn = async (email: string, password: string) => {
    if (!password) return setError(AUTH_ERRORS.missingPassword);
    setBusy(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setError(authErrorMessage(error.code));
      return setBusy(false);
    }
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", data.user.id)
      .maybeSingle();
    router.replace(profile || profileError ? "/biblioteca" : "/auth/nombre");
  };
  const signUp = async (username: string, email: string, password: string) => {
    if (!isValidUsername(username)) return setError(AUTH_ERRORS.username);
    if (!isStrongPassword(password)) return setError(AUTH_ERRORS.password);
    setBusy(true);
    const supabase = createClient();
    const { data: taken, error: checkError } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();
    if (checkError || taken) {
      setError(taken ? AUTH_ERRORS.taken : AUTH_ERRORS.generic);
      return setBusy(false);
    }
    // Si el email ya existe, Supabase responde igual: no se revela.
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setBusy(false);
    if (error) return setError(authErrorMessage(error.code));
    formRef.current?.reset();
    setSentTo(email);
  };
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const fields = new FormData(e.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    setError(null);
    if (!isValidEmail(email)) return setError(AUTH_ERRORS.email);
    try {
      if (tab === "in") await signIn(email, password);
      else
        await signUp(
          normalizeUsername(String(fields.get("username") ?? "")),
          email,
          password,
        );
    } catch {
      setError(AUTH_ERRORS.generic);
      setBusy(false);
    }
  };
  const submitLabel =
    tab === "in"
      ? busy
        ? "ENTRANDO…"
        : "ENTRAR AL VAULT"
      : busy
        ? "CREANDO CUENTA…"
        : "CREAR CUENTA";
  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        <div className="auth-header">
          <div className="mark"></div>
          <h2 className="neon-cyan">ARCADE VAULT</h2>
          <div
            className="mono"
            style={{
              fontSize: 11,
              color: "var(--ink-faint)",
              letterSpacing: "0.16em",
              marginTop: 6,
            }}
          >
            ACCESO AL SISTEMA · v2.6
          </div>
        </div>
        {sentTo ? (
          <div className="auth-notice" role="status">
            <h3>REVISA TU CORREO</h3>
            <p>
              Si {sentTo} puede registrarse, recibirá un enlace para confirmar
              la cuenta. Ábrelo en este mismo navegador. Tu nombre se reserva al
              confirmar el email; si otra persona lo confirma antes, te pediremos
              otro.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => changeTab("in")}
            >
              VOLVER A INICIAR SESIÓN
            </button>
          </div>
        ) : (
          <>
            <div className="auth-tabs">
              <button
                type="button"
                className={tab === "in" ? "on" : ""}
                onClick={() => changeTab("in")}
                disabled={busy}
              >
                INICIAR SESIÓN
              </button>
              <button
                type="button"
                className={tab === "up" ? "on" : ""}
                onClick={() => changeTab("up")}
                disabled={busy}
              >
                CREAR CUENTA
              </button>
            </div>
            <form ref={formRef} onSubmit={submit} noValidate>
              {tab === "up" && (
                <div className="field slide-in">
                  <label htmlFor="auth-user">Nombre de jugador</label>
                  <input
                    id="auth-user"
                    name="username"
                    placeholder="PX_KAI"
                    autoComplete="username"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={12}
                    style={{ textTransform: "uppercase" }}
                  />
                  <span className="field-hint">
                    3-12 caracteres: letras, números y _. No se puede cambiar. Se
                    reserva al confirmar el email.
                  </span>
                </div>
              )}
              <div className="field">
                <label htmlFor="auth-email">Correo electrónico</label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="jugador@vault.gg"
                />
              </div>
              <div className="field">
                <label htmlFor="auth-pass">Contraseña</label>
                <input
                  id="auth-pass"
                  name="password"
                  type="password"
                  autoComplete={
                    tab === "in" ? "current-password" : "new-password"
                  }
                  placeholder="••••••••"
                />
                {tab === "up" && (
                  <span className="field-hint">{PASSWORD_HINT}</span>
                )}
              </div>
              {tab === "in" && (
                <Link href="/auth/recuperar" className="auth-link">
                  ¿OLVIDASTE LA CONTRASEÑA?
                </Link>
              )}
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
                {submitLabel}
              </button>
            </form>
            <button
              type="button"
              className="btn ghost"
              style={{ width: "100%", marginTop: 10 }}
              onClick={() => router.push("/biblioteca")}
            >
              JUGAR COMO INVITADO
            </button>
            <div className="auth-divider">O CONTINÚA CON</div>
            <div className="social">
              <button
                className="btn ghost"
                type="button"
                onClick={() => signInWith("google")}
                disabled={busy}
              >
                ◆ GOOGLE
              </button>
              <button
                className="btn ghost"
                type="button"
                onClick={() => signInWith("github")}
                disabled={busy}
              >
                ▣ GITHUB
              </button>
            </div>
          </>
        )}
        <div
          style={{
            marginTop: 18,
            textAlign: "center",
            fontSize: 11,
            color: "var(--ink-faint)",
            letterSpacing: "0.1em",
          }}
        >
          AL ENTRAR ACEPTAS LOS TÉRMINOS DEL SALÓN ARCADE
        </div>
      </div>
    </div>
  );
}
