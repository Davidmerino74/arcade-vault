"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import {
  createTetris,
  type TetrisStats,
  type TetrisStatus,
} from "@/lib/games/tetris";
import type { GameCanvasProps } from "@/lib/games/registry";

export function TetrisCanvas({ gameRef, onStats, onStatus }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Siempre la versión actual del callback, sin recrear el motor.
  const emitStats = useEffectEvent((stats: TetrisStats) => onStats(stats));
  const emitStatus = useEffectEvent((status: TetrisStatus) => onStatus(status));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createTetris(canvas, {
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
        className="tetris-canvas"
        aria-label="Juego Tetris"
      />
      <div className="tetris-touch-notice">REQUIERE TECLADO</div>
    </>
  );
}
