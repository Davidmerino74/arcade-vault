"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import {
  createArkanoid,
  type ArkanoidStats,
  type ArkanoidStatus,
} from "@/lib/games/arkanoid";
import type { GameCanvasProps } from "@/lib/games/registry";
export function ArkanoidCanvas({
  gameRef,
  onStats,
  onStatus,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Siempre la versión actual del callback, sin recrear el motor.
  const emitStats = useEffectEvent((stats: ArkanoidStats) => onStats(stats));
  const emitStatus = useEffectEvent((status: ArkanoidStatus) =>
    onStatus(status),
  );
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createArkanoid(canvas, {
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
        className="arkanoid-canvas"
        aria-label="Juego Arkanoid"
      />
      <div className="arkanoid-touch-notice">REQUIERE TECLADO</div>
    </>
  );
}
