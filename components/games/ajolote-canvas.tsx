"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import {
  createAjolote,
  type AjoloteStats,
  type AjoloteStatus,
} from "@/lib/games/ajolote";
import type { GameCanvasProps } from "@/lib/games/registry";
export function AjoloteCanvas({ gameRef, onStats, onStatus }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Siempre la versión actual del callback, sin recrear el motor.
  const emitStats = useEffectEvent((stats: AjoloteStats) => onStats(stats));
  const emitStatus = useEffectEvent((status: AjoloteStatus) =>
    onStatus(status),
  );
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createAjolote(canvas, {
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
    <canvas
      ref={canvasRef}
      className="ajolote-canvas"
      aria-label="Juego Ajolote"
    />
  );
}
