import type { ScoreRow } from "@/lib/games";

/** Podio + tabla del Salón. Presentacional: sirve en servidor y en cliente. */
export function HallBoard({
  rows,
  boardKey,
}: {
  rows: ScoreRow[];
  boardKey: string;
}) {
  if (rows.length === 0) {
    return (
      <div
        className="pixel"
        style={{
          textAlign: "center",
          padding: 80,
          fontSize: 14,
          color: "var(--ink-faint)",
        }}
      >
        SIN PUNTUACIONES AÚN
      </div>
    );
  }

  const slot = (i: number) => rows[i] ?? null;
  const fmt = (r: ScoreRow | null) => ({
    name: r?.name ?? "---",
    score: r ? r.score.toLocaleString("es-ES") : "—",
    date: r?.date ?? "",
  });
  const first = fmt(slot(0));
  const second = fmt(slot(1));
  const third = fmt(slot(2));

  return (
    <>
      <div className="podium">
        <div className="podium-slot silver">
          <div className="rank-num">02</div>
          <div className="name">{second.name}</div>
          <div className="score">{second.score}</div>
          <div className="date">{second.date}</div>
        </div>
        <div className="podium-slot gold">
          <div
            className="pixel"
            style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}
          >
            CAMPEÓN
          </div>
          <div className="rank-num" style={{ fontSize: 36, marginTop: 4 }}>
            01
          </div>
          <div className="name">{first.name}</div>
          <div className="score" style={{ fontSize: 20 }}>
            {first.score}
          </div>
          <div className="date">{first.date}</div>
        </div>
        <div className="podium-slot bronze">
          <div className="rank-num">03</div>
          <div className="name">{third.name}</div>
          <div className="score">{third.score}</div>
          <div className="date">{third.date}</div>
        </div>
      </div>

      <div className="hall-table">
        <div className="th">
          <div>RANGO</div>
          <div>JUGADOR</div>
          <div>PUNTUACIÓN</div>
          <div>FECHA</div>
        </div>
        {rows.map((r, i) => (
          <div
            key={boardKey + r.name + i}
            className={
              "tr" + (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")
            }
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
            <div className="pl">{r.name}</div>
            <div className="sc">{r.score.toLocaleString("es-ES")}</div>
            <div className="dt">{r.date}</div>
          </div>
        ))}
      </div>
    </>
  );
}
