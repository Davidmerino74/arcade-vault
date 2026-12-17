"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import {
  createLaberinto,
  type LaberintoStats,
  type LaberintoStatus,
} from "@/lib/games/laberinto-puntos";
import type { GameCanvasProps } from "@/lib/games/registry";
export function LaberintoPuntosCanvas({
  gameRef,
  onStats,
  onStatus,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Siempre la versión actual del callback, sin recrear el motor.
  const emitStats = useEffectEvent((stats: LaberintoStats) => onStats(stats));
  const emitStatus = useEffectEvent((status: LaberintoStatus) =>
    onStatus(status),
  );
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createLaberinto(canvas, {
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
      className="laberinto-puntos-canvas"
      aria-label="Juego Laberinto Neón"
    />
  );
}
