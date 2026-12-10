"use client";

import { useActionState, useState } from "react";
import { sendContact } from "@/app/acerca/actions";
import type { ContactInput, ContactState } from "@/lib/contact";

const EMPTY: ContactInput = { name: "", email: "", msg: "" };
const INITIAL: ContactState = { status: "idle" };

export function ContactForm() {
  // useActionState no se puede reiniciar: se remonta cambiando la key
  const [round, setRound] = useState(0);
  return <ContactFields key={round} onReset={() => setRound(round + 1)} />;
}

function ContactFields({ onReset }: { onReset: () => void }) {
  const [state, formAction, isPending] = useActionState(sendContact, INITIAL);
  const [form, setForm] = useState(EMPTY);
  const [shake, setShake] = useState(false);

  // preventDefault cancela la action: con campos vacíos no hay petición
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (!form.name.trim() || !form.email.trim() || !form.msg.trim()) {
      e.preventDefault();
      setShake(true);
      setTimeout(() => setShake(false), 400);
    }
  };

  const set = (key: keyof ContactInput) => {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [key]: e.target.value });
  };

  return (
    <form
      className={"contact-form" + (shake ? " shake" : "")}
      action={formAction}
      onSubmit={onSubmit}
    >
      {state.status !== "success" ? (
        <>
          <div className="field">
            <label htmlFor="contact-name">NOMBRE</label>
            <input
              id="contact-name"
              name="name"
              value={form.name}
              onChange={set("name")}
              placeholder="px_kai"
            />
          </div>
          <div className="field">
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              value={form.email}
              onChange={set("email")}
              placeholder="jugador@vault.gg"
            />
          </div>
          <div className="field">
            <label htmlFor="contact-msg">MENSAJE</label>
            <textarea
              id="contact-msg"
              name="msg"
              rows={5}
              value={form.msg}
              onChange={set("msg")}
              placeholder="Cuéntanos qué tienes en mente…"
            />
          </div>

          {/* Honeypot: invisible para personas, los bots lo rellenan */}
          <input
            name="website"
            aria-hidden="true"
            tabIndex={-1}
            autoComplete="off"
            style={{ position: "absolute", left: -9999, opacity: 0 }}
          />

          {state.status === "error" && !isPending && (
            <p
              className="mono neon-magenta"
              role="alert"
              style={{ fontSize: 12, margin: "0 0 12px" }}
            >
              ✖ {state.message}
            </p>
          )}

          <button
            className="btn xl press"
            type="submit"
            disabled={isPending}
            style={{ width: "100%", opacity: isPending ? 0.5 : 1 }}
          >
            ▶  ENVIAR MENSAJE
          </button>
        </>
      ) : (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span>
            <span className="dot y"></span>
            <span className="dot g"></span>
            <span className="term-title">VAULT-OS {"//"} TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message
              --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS,{" "}
              {state.name.toUpperCase()}.<span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button className="btn ghost" type="button" onClick={onReset}>
                ENVIAR OTRO MENSAJE
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
