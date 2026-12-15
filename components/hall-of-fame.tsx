"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { HallBoard } from "@/components/hall-board";
import { seededScores, type Game } from "@/lib/games";

// Juego con puntuaciones reales: su tabla llega ya resuelta desde el servidor.
const REAL_GAME_ID = "asteroides";

export function HallOfFame({
  games,
  realBoard,
}: {
  games: Game[];
  realBoard: ReactNode;
}) {
  const [tab, setTab] = useState(games[0].id);
  const rows = useMemo(() => seededScores(tab.length * 23 + 7, 12), [tab]);

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      <div className="hall-tabs">
        {games.map((g) => (
          <button
            key={g.id}
            type="button"
            className={"chip" + (tab === g.id ? " active" : "")}
            onClick={() => setTab(g.id)}
          >
            {g.title}
          </button>
        ))}
      </div>

      {tab === REAL_GAME_ID ? (
        realBoard
      ) : (
        <HallBoard rows={rows} boardKey={tab} />
      )}

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/biblioteca" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}
