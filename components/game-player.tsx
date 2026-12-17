"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { submitScore } from "@/app/juegos/[id]/jugar/actions";
import { useSession } from "@/components/auth/use-session";
import { SkinPicker } from "@/components/games/skin-picker";
import { TouchControls } from "@/components/games/touch-controls";
import { useSkin } from "@/components/games/use-skin";
import { TOUCH_QUERY } from "@/lib/games/touch";
import {
  GAME_REGISTRY,
  type GameHandle,
  type GameStats,
  type GameStatus,
} from "@/lib/games/registry";
const LIVES = 3;
const POINTS_PER_LEVEL = 2500;
const NAME_RE = /^[A-Z0-9_ ]{1,12}$/;
const SAVE_ERRORS = {
  invalid: "NOMBRE NO VÁLIDO: 1-12 CARACTERES (A-Z, 0-9, _ Y ESPACIO)",
  reserved: "ESE NOMBRE ES DE UN JUGADOR REGISTRADO. ELIGE OTRO",
  failed: "NO SE PUDO GUARDAR. INTÉNTALO DE NUEVO",
} as const;
// Ocupa siempre el ancho del texto más largo: el HUD no se mueve al cambiar.
function Reserve({ value, max }: { value: string; max: string }) {
  return (
    <span className="hud-reserve">
      <span>{value}</span>
      <span className="ghost" aria-hidden="true">
        {max}
      </span>
    </span>
  );
}

export function GamePlayer({ id, title }: { id: string; title: string }) {
  // Juego con motor real si está en el registro; si no, arena simulada.
  const entry = GAME_REGISTRY[id];
  const isReal = entry !== undefined;
  // Arena simulada (resto de juegos)
  const [simScore, setSimScore] = useState(0);
  const [simPaused, setSimPaused] = useState(false);
  const [simOver, setSimOver] = useState(false);
  // Motor real
  const gameRef = useRef<GameHandle | null>(null);
  const [stats, setStats] = useState<GameStats>(
    entry?.initial ?? { score: 0, level: 1 },
  );
  const [status, setStatus] = useState<GameStatus>("ready");
  const [skin, setSkin] = useSkin();
  // Los efectos del canvas van antes: aquí el motor ya existe.
  useEffect(() => {
    gameRef.current?.setSkin?.(skin);
  }, [skin, entry]);
  const [name, setName] = useState("INVITADO");
  // Con perfil el nombre es fijo; el invitado lo escribe.
  const session = useSession();
  const username = session.status === "user" ? session.username : null;
  const playerName = username ?? name;
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const score = isReal ? stats.score : simScore;
  const lives = isReal ? (stats.lives ?? LIVES) : LIVES;
  const lines = stats.lines ?? 0;
  const length = stats.length ?? 0;
  const level = isReal
    ? stats.level
    : 1 + Math.floor(simScore / POINTS_PER_LEVEL);
  const paused = isReal ? status === "paused" : simPaused;
  const over = isReal ? status === "over" : simOver;
  const showLives = entry ? entry.hud.lives : true;
  const showLines = entry ? entry.hud.lines : false;
  const showLength = entry?.hud.length ?? false;
  useEffect(() => {
    if (isReal || simOver || simPaused) return;
    const t = setInterval(
      () => setSimScore((s) => s + Math.floor(10 + Math.random() * 90)),
      220,
    );
    return () => clearInterval(t);
  }, [isReal, simOver, simPaused]);
  // "ready" = motor recién creado. Con cacheComponents el estado de React
  // sobrevive al salir y volver, así que se descarta el guardado anterior.
  const onEngineStatus = (next: GameStatus) => {
    setStatus(next);
    if (next === "ready") {
      setSaved(false);
      setSaveError(null);
    }
  };
  const togglePause = () => {
    if (!isReal) setSimPaused((p) => !p);
    else if (paused) gameRef.current?.resume();
    else gameRef.current?.pause();
  };
  const finish = () => {
    if (isReal) gameRef.current?.end();
    else setSimOver(true);
  };
  const save = async () => {
    if (saving || saved) return;
    if (!isReal) {
      setSaved(true);
      return;
    }
    const clean = playerName.trim().toUpperCase();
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
    if (isReal) {
      gameRef.current?.restart();
      return;
    }
    setSimScore(0);
    setSimPaused(false);
    setSimOver(false);
  };
  return (
    <div
      className="av-player fade-in"
      // La pulsación larga no abre el menú en táctil (salvo en el nombre).
      onContextMenu={(e) => {
        if (e.target instanceof HTMLInputElement) return;
        if (window.matchMedia(TOUCH_QUERY).matches) e.preventDefault();
      }}
    >
      <div className="player-hud">
        <div className="hud-stats">
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              <Reserve value={playerName} max={"0".repeat(12)} />
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">
              <Reserve value={score.toLocaleString("es-ES")} max="99.999" />
            </div>
          </div>
          {showLives && (
            <div className="hud-stat lives">
              <div className="l">Vidas</div>
              <div className="v">
                <Reserve
                  value={"♥ ".repeat(lives).trim()}
                  max={"♥ ".repeat(LIVES).trim()}
                />
              </div>
            </div>
          )}
          {showLines && (
            <div className="hud-stat">
              <div className="l">Líneas</div>
              <div className="v">
                <Reserve value={lines.toLocaleString("es-ES")} max="999" />
              </div>
            </div>
          )}
          {showLength && (
            <div className="hud-stat">
              <div className="l">Longitud</div>
              <div className="v">
                <Reserve value={length.toLocaleString("es-ES")} max="999" />
              </div>
            </div>
          )}
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button type="button" className="btn yellow" onClick={togglePause}>
            <Reserve value={paused ? "REANUDAR" : "PAUSA"} max="REANUDAR" />
          </button>
          <button type="button" className="btn magenta" onClick={finish}>
            FIN
          </button>
          <Link href={`/juegos/${id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>
      <div className="crt">
        <div
          className="crt-screen"
          // Tocar la pantalla en "ready" equivale a Espacio.
          onPointerUp={(e) => {
            if (status !== "ready" || e.pointerType === "mouse") return;
            gameRef.current?.press("Space");
            gameRef.current?.release("Space");
          }}
        >
          {entry ? (
            <entry.Canvas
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
      {entry && (
        <TouchControls
          buttons={entry.touch}
          gameRef={gameRef}
          status={status}
        />
      )}
      {entry?.skins && <SkinPicker skin={skin} onSelect={setSkin} />}
      {over && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{score.toLocaleString("es-ES")}</div>
            {!saved ? (
              <div className="input-row">
                {username ? (
                  <div className="player-tag">{username}</div>
                ) : (
                  <input
                    value={name}
                    onChange={(e) => {
                      setName(
                        e.target.value.toUpperCase().slice(0, isReal ? 12 : 10),
                      );
                      setSaveError(null);
                    }}
                    placeholder="TUS INICIALES"
                  />
                )}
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
