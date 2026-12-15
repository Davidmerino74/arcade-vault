"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AsteroidsCanvas } from "@/components/games/asteroids-canvas";
import { submitScore } from "@/app/juegos/[id]/jugar/actions";
import type {
  AsteroidsGame,
  AsteroidsStats,
  AsteroidsStatus,
} from "@/lib/games/asteroids";

const LIVES = 3;
const POINTS_PER_LEVEL = 2500;
const NAME_RE = /^[A-Z0-9_ ]{1,12}$/;

const SAVE_ERRORS = {
  invalid: "NOMBRE NO VÁLIDO: 1-12 CARACTERES (A-Z, 0-9, _ Y ESPACIO)",
  failed: "NO SE PUDO GUARDAR. INTÉNTALO DE NUEVO",
} as const;

export function GamePlayer({ id, title }: { id: string; title: string }) {
  const isAsteroids = id === "asteroides";

  // Arena simulada (resto de juegos)
  const [simScore, setSimScore] = useState(0);
  const [simPaused, setSimPaused] = useState(false);
  const [simOver, setSimOver] = useState(false);

  // Motor real (asteroides)
  const gameRef = useRef<AsteroidsGame | null>(null);
  const [stats, setStats] = useState<AsteroidsStats>({
    score: 0,
    lives: LIVES,
    level: 1,
  });
  const [status, setStatus] = useState<AsteroidsStatus>("ready");

  const [name, setName] = useState("INVITADO");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const score = isAsteroids ? stats.score : simScore;
  const lives = isAsteroids ? stats.lives : LIVES;
  const level = isAsteroids
    ? stats.level
    : 1 + Math.floor(simScore / POINTS_PER_LEVEL);
  const paused = isAsteroids ? status === "paused" : simPaused;
  const over = isAsteroids ? status === "over" : simOver;

  useEffect(() => {
    if (isAsteroids || simOver || simPaused) return;
    const t = setInterval(
      () => setSimScore((s) => s + Math.floor(10 + Math.random() * 90)),
      220,
    );
    return () => clearInterval(t);
  }, [isAsteroids, simOver, simPaused]);

  // "ready" = motor recién creado. Con cacheComponents el estado de React
  // sobrevive al salir y volver, así que se descarta el guardado anterior.
  const onEngineStatus = (next: AsteroidsStatus) => {
    setStatus(next);
    if (next === "ready") {
      setSaved(false);
      setSaveError(null);
    }
  };

  const togglePause = () => {
    if (!isAsteroids) setSimPaused((p) => !p);
    else if (paused) gameRef.current?.resume();
    else gameRef.current?.pause();
  };

  const finish = () => {
    if (isAsteroids) gameRef.current?.end();
    else setSimOver(true);
  };

  const save = async () => {
    if (saving || saved) return;
    if (!isAsteroids) {
      setSaved(true);
      return;
    }
    const clean = name.trim().toUpperCase();
    if (!NAME_RE.test(clean)) {
      setSaveError(SAVE_ERRORS.invalid);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await submitScore({ gameId: id, name: clean, score });
      if (res.ok) setSaved(true);
      else setSaveError(SAVE_ERRORS[res.error]);
    } catch {
      setSaveError(SAVE_ERRORS.failed);
    } finally {
      setSaving(false);
    }
  };

  const restart = () => {
    setSaved(false);
    setSaveError(null);
    if (isAsteroids) {
      gameRef.current?.restart();
      return;
    }
    setSimScore(0);
    setSimPaused(false);
    setSimOver(false);
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {name}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{score.toLocaleString("es-ES")}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{"♥ ".repeat(lives).trim()}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="btn yellow"
            onClick={togglePause}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button
            type="button"
            className="btn magenta"
            onClick={finish}
          >
            FIN
          </button>
          <Link href={`/juegos/${id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {isAsteroids ? (
            <AsteroidsCanvas
              gameRef={gameRef}
              onStats={setStats}
              onStatus={onEngineStatus}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {paused && (
            <div
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {over && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{score.toLocaleString("es-ES")}</div>
            {!saved ? (
              <div className="input-row">
                <input
                  value={name}
                  onChange={(e) => {
                    setName(
                      e.target.value
                        .toUpperCase()
                        .slice(0, isAsteroids ? 12 : 10),
                    );
                    setSaveError(null);
                  }}
                  placeholder="TUS INICIALES"
                />
                <button
                  type="button"
                  className="btn yellow"
                  onClick={save}
                  disabled={saving}
                >
                  {saving ? "GUARDANDO…" : "GUARDAR PUNTUACIÓN"}
                </button>
              </div>
            ) : (
              <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
            )}
            {saveError && !saved && (
              <div
                role="alert"
                className="pixel"
                style={{ color: "#ff3b3b", fontSize: 10, marginTop: 10 }}
              >
                ▸ {saveError}
              </div>
            )}
            <div className="actions">
              <button type="button" className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <Link href="/biblioteca" className="btn magenta">
                VOLVER AL VAULT
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
