"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/auth/use-session";
import { createClient } from "@/lib/supabase/client";

export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isHome = pathname === "/";
  const isLibrary =
    pathname.startsWith("/biblioteca") || pathname.startsWith("/juegos");
  const isHall = pathname.startsWith("/salon");
  const isAbout = pathname.startsWith("/acerca");
  const isAuth = pathname.startsWith("/auth");
  const close = () => setOpen(false);
  const router = useRouter();
  const session = useSession();
  const signOut = async () => {
    close();
    // "local": cierra solo este navegador.
    await createClient().auth.signOut({ scope: "local" });
    router.refresh();
  };

  return (
    <>
      <nav className="av-nav">
        <Link href="/" className="logo">
          <div className="logo-mark"></div>
          <div className="logo-text neon-cyan">
            ARCADE <span className="neon-magenta">VAULT</span>
          </div>
        </Link>
        <div className="links">
          <Link href="/" className={isHome ? "active" : ""}>
            Inicio
          </Link>
          <Link href="/biblioteca" className={isLibrary ? "active" : ""}>
            Biblioteca
          </Link>
          <Link href="/salon" className={isHall ? "active" : ""}>
            Salón de la Fama
          </Link>
          <Link href="/acerca" className={isAbout ? "active" : ""}>
            Acerca de
          </Link>
        </div>
        <div className="spacer"></div>
        <div className="coin-counter">
          <span className="coin"></span>
          <span>CRÉDITOS · 03</span>
        </div>
        {session.status === "user" ? (
          <div className="user-box">
            {session.username ? (
              <span className="user-name">{session.username}</span>
            ) : (
              <Link href="/auth/nombre" className="user-name">
                ELIGE NOMBRE
              </Link>
            )}
            <button type="button" className="btn ghost" onClick={signOut}>
              SALIR
            </button>
          </div>
        ) : (
          // Cargando: ocupa el mismo hueco, sin verse.
          <Link
            href="/auth"
            className={
              "btn auth-btn" + (session.status === "loading" ? " pending" : "")
            }
          >
            Iniciar Sesión
          </Link>
        )}
        <button
          type="button"
          className="btn ghost hamburger"
          onClick={() => setOpen(true)}
          aria-label="Menú"
        >
          ≡
        </button>
      </nav>

      <div
        className={"av-mobile-backdrop" + (open ? " open" : "")}
        onClick={close}
      ></div>
      <aside className={"av-mobile-panel" + (open ? " open" : "")}>
        <div
          className="pixel neon-cyan"
          style={{ fontSize: 11, marginBottom: 16 }}
        >
          MENÚ
        </div>
        <Link href="/" className={isHome ? "active" : ""} onClick={close}>
          Inicio
        </Link>
        <Link
          href="/biblioteca"
          className={isLibrary ? "active" : ""}
          onClick={close}
        >
          Biblioteca
        </Link>
        <Link href="/salon" className={isHall ? "active" : ""} onClick={close}>
          Salón de la Fama
        </Link>
        <Link
          href="/acerca"
          className={isAbout ? "active" : ""}
          onClick={close}
        >
          Acerca de
        </Link>
        {session.status === "guest" && (
          <Link href="/auth" className={isAuth ? "active" : ""} onClick={close}>
            Iniciar Sesión
          </Link>
        )}
        {session.status === "user" && (
          <>
            {session.username ? (
              <div className="panel-user">{session.username}</div>
            ) : (
              <Link href="/auth/nombre" onClick={close}>
                ELIGE NOMBRE
              </Link>
            )}
            <button type="button" className="btn ghost" onClick={signOut}>
              SALIR
            </button>
          </>
        )}
        <div style={{ flex: 1 }}></div>
        <div
          className="pixel"
          style={{
            fontSize: 9,
            color: "var(--ink-faint)",
            letterSpacing: "0.16em",
          }}
        >
          CRÉDITOS · 03
        </div>
      </aside>
    </>
  );
}
