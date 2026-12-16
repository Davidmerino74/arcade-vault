"use client";
import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import type { GameHandle, GameStatus, TouchButton } from "@/lib/games/registry";
const REPEAT_DELAY_MS = 170;
const REPEAT_EVERY_MS = 50;
// Flechas dibujadas: la fuente pixel no las trae y en móvil salen como emoji.
const DPAD = [
  { code: "ArrowUp", dir: "up", path: "M12 4 20 16H4Z" },
  { code: "ArrowRight", dir: "right", path: "M8 4l12 8-12 8Z" },
  { code: "ArrowDown", dir: "down", path: "M4 8h16l-8 12Z" },
  { code: "ArrowLeft", dir: "left", path: "M16 4v16L4 12Z" },
] as const;
const SLOTS = ["b", "a"] as const;

type Held = {
  el: HTMLElement;
  delay?: ReturnType<typeof setTimeout>;
  every?: ReturnType<typeof setInterval>;
};
// Gamepad en pantalla; el CSS solo los muestra con puntero táctil.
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
      current.el.classList.remove("on");
      held.current.delete(code);
      gameRef.current?.release(code);
    },
    [gameRef],
  );
  const press = ({ code, repeat }: TouchButton, el: HTMLElement) => {
    if (held.current.has(code)) return;
    const current: Held = { el };
    held.current.set(code, current);
    el.classList.add("on");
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
  // Sin botón asignado, la tecla se ve apagada y no responde.
  const bind = (b: TouchButton | undefined) =>
    b
      ? {
          "data-code": b.code,
          "aria-label": b.ariaLabel,
          onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            press(b, e.currentTarget);
          },
          onPointerUp: () => release(b.code),
          onPointerCancel: () => release(b.code),
          onLostPointerCapture: () => release(b.code),
          // Activación sin puntero (teclado o lector de pantalla).
          onClick: (e: MouseEvent) => {
            if (e.detail !== 0) return;
            gameRef.current?.press(b.code);
            gameRef.current?.release(b.code);
          },
        }
      : { disabled: true, "aria-hidden": true };
  return (
    <div className="touch-controls gp" role="group" aria-label="Gamepad">
      <div className="gp-body">
        <div className="gp-col gp-col-left">
          <div className="gp-dpad">
            {DPAD.map(({ code, dir, path }) => (
              <button
                key={code}
                type="button"
                className={`dp dp-${dir}`}
                {...bind(
                  buttons.find((b) => b.zone === "pad" && b.code === code),
                )}
              >
                <svg
                  className="dp-arrow"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d={path} fill="currentColor" />
                </svg>
              </button>
            ))}
            <div className="dp-hub" aria-hidden="true">
              <span className="dp-hub-gem" />
            </div>
          </div>
        </div>
        <div className="gp-col gp-col-right">
          <div className="gp-actions">
            {SLOTS.map((slot) => {
              const button = buttons.find(
                (b) => b.zone === "action" && b.slot === slot,
              );
              return (
                <div className="ab-slot" key={slot}>
                  <button
                    type="button"
                    className={`ab ${slot}`}
                    {...bind(button)}
                  >
                    <span className="ab-ring" />
                    <span className="ab-letter pixel">
                      {slot.toUpperCase()}
                    </span>
                  </button>
                  <span className="ab-tag pixel" aria-hidden="true">
                    {button?.zone === "action" ? button.label : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
