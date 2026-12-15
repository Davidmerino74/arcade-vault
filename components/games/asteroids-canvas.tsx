"use client";
import { type RefObject, useEffect, useEffectEvent, useRef } from "react";
import {
  createAsteroids,
  type AsteroidsCallbacks,
  type AsteroidsGame,
  type AsteroidsStats,
  type AsteroidsStatus,
} from "@/lib/games/asteroids";
type Props = AsteroidsCallbacks & {
  gameRef: RefObject<AsteroidsGame | null>; // instancia para el padre
};
export function AsteroidsCanvas({ gameRef, onStats, onStatus }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Siempre la versión actual del callback, sin recrear el motor.
  const emitStats = useEffectEvent((stats: AsteroidsStats) => onStats(stats));
  const emitStatus = useEffectEvent((status: AsteroidsStatus) =>
    onStatus(status),
  );
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createAsteroids(canvas, {
      onStats: (stats) => emitStats(stats),
      onStatus: (status) => emitStatus(status),
    });
    gameRef.current = game;
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, [gameRef]);
  return (
    <>
      <canvas
        ref={canvasRef}
        className="asteroids-canvas"
        aria-label="Juego Asteroides"
      />
      <div className="asteroids-touch-notice">REQUIERE TECLADO</div>
    </>
  );
}
