"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import {
  createSnake,
  type SnakeStats,
  type SnakeStatus,
} from "@/lib/games/snake";
import type { GameCanvasProps } from "@/lib/games/registry";
export function SnakeCanvas({ gameRef, onStats, onStatus }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Siempre la versión actual del callback, sin recrear el motor.
  const emitStats = useEffectEvent((stats: SnakeStats) => onStats(stats));
  const emitStatus = useEffectEvent((status: SnakeStatus) => onStatus(status));
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createSnake(canvas, {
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
        className="snake-canvas"
        aria-label="Juego Snake"
      />
      <div className="snake-touch-notice">REQUIERE TECLADO</div>
    </>
  );
}
