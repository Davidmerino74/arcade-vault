"use client";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { GameHandle, GameStatus, TouchButton } from "@/lib/games/registry";
const REPEAT_DELAY_MS = 170;
const REPEAT_EVERY_MS = 50;
// Flechas dibujadas: la fuente pixel no las trae y en móvil salen como emoji.
const ARROW_TURN: Partial<Record<TouchButton["code"], string>> = {
  ArrowUp: "0deg",
  ArrowRight: "90deg",
  ArrowDown: "180deg",
  ArrowLeft: "270deg",
};

type Held = {
  el: HTMLElement;
  delay?: ReturnType<typeof setTimeout>;
  every?: ReturnType<typeof setInterval>;
};
// Botones en pantalla; el CSS solo los muestra con puntero táctil.
export function TouchControls({
  buttons,
  gameRef,
  status,
}: {
  buttons: readonly TouchButton[];
  gameRef: RefObject<GameHandle | null>;
  status: GameStatus;
}) {
  const held = useRef(new Map<TouchButton["code"], Held>());
  const release = useCallback(
    (code: TouchButton["code"]) => {
      const current = held.current.get(code);
      if (!current) return;
      clearTimeout(current.delay);
      clearInterval(current.every);
      delete current.el.dataset.pressed;
      held.current.delete(code);
      gameRef.current?.release(code);
    },
    [gameRef],
  );
  const press = ({ code, repeat }: TouchButton, el: HTMLElement) => {
    if (held.current.has(code)) return;
    const current: Held = { el };
    held.current.set(code, current);
    el.dataset.pressed = "true";
    gameRef.current?.press(code);
    if (!repeat) return;
    current.delay = setTimeout(() => {
      const again = () => gameRef.current?.press(code, true);
      again();
      current.every = setInterval(again, REPEAT_EVERY_MS);
    }, REPEAT_DELAY_MS);
  };
  // Nada queda pulsado al pausar, terminar la partida o desmontar.
  useEffect(() => {
    const map = held.current;
    if (status === "paused" || status === "over") {
      for (const code of [...map.keys()]) release(code);
    }
  }, [status, release]);
  useEffect(() => {
    const map = held.current;
    return () => {
      for (const code of [...map.keys()]) release(code);
    };
  }, [release]);
  const renderZone = (zone: TouchButton["zone"]) => (
    <div className={`touch-${zone}`}>
      {buttons
        .filter((b) => b.zone === zone)
        .map((b) => (
          <button
            key={b.code}
            type="button"
            className="touch-btn"
            data-code={b.code}
            aria-label={b.ariaLabel}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              press(b, e.currentTarget);
            }}
            onPointerUp={() => release(b.code)}
            onPointerCancel={() => release(b.code)}
            onLostPointerCapture={() => release(b.code)}
            // Activación sin puntero (teclado o lector de pantalla).
            onClick={(e) => {
              if (e.detail !== 0) return;
              gameRef.current?.press(b.code);
              gameRef.current?.release(b.code);
            }}
          >
            {b.code in ARROW_TURN && b.label.length === 1 ? (
              <svg
                viewBox="0 0 10 10"
                width="20"
                height="20"
                aria-hidden="true"
                style={{ rotate: ARROW_TURN[b.code] }}
              >
                <path d="M5 1 9.5 8.5h-9z" fill="currentColor" />
              </svg>
            ) : (
              b.label
            )}
          </button>
        ))}
    </div>
  );
  return (
    <div className="touch-controls">
      {renderZone("pad")}
      {renderZone("action")}
    </div>
  );
}
