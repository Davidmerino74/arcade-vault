"use client";
import { useState } from "react";
const TOTAL_POKEMON = 151;
const ARTWORK_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork";
// Cada nivel cambia cómo se muestra el contador (ordenados por `desde`).
const NIVELES = [
  {
    desde: 0,
    etiqueta: "CALENTANDO",
    color: "text-av-ink-dim",
    tamano: "text-6xl",
  },
  {
    desde: 5,
    etiqueta: "BUEN RITMO",
    color: "text-av-cyan",
    tamano: "text-7xl",
  },
  {
    desde: 10,
    etiqueta: "¡EN RACHA!",
    color: "text-av-green",
    tamano: "text-8xl",
  },
  {
    desde: 20,
    etiqueta: "IMPARABLE",
    color: "text-av-yellow",
    tamano: "text-9xl",
  },
  {
    desde: 50,
    etiqueta: "LEYENDA ARCADE",
    color: "text-av-magenta",
    tamano: "text-9xl",
  },
];
const BTN = "pixel cursor-pointer border-2 px-6 py-3 transition-colors";
export function Contador() {
  const [cuenta, setCuenta] = useState(0);
  const nivel = NIVELES.findLast((n) => cuenta >= n.desde)!;
  // 1..151 cíclico; con 0 no hay Pokémon aún.
  const pokemonId = cuenta && ((cuenta - 1) % TOTAL_POKEMON) + 1;
  return (
    <section className="flex flex-col items-center gap-6 py-12 text-center">
      <div className="kicker pixel neon-yellow">▸ CONTADOR</div>
      <div
        aria-live="polite"
        className={`pixel ${nivel.color} ${nivel.tamano} transition-all duration-200 ${
          cuenta % 2 ? "-rotate-3" : ""
        }`}
        style={{ textShadow: "0 0 18px currentColor" }}
      >
        {cuenta}
      </div>
      <div className="pixel text-av-ink-dim text-sm">{nivel.etiqueta}</div>
      <div className="flex h-56 w-56 flex-col items-center justify-center">
        {pokemonId ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={pokemonId}
              src={`${ARTWORK_URL}/${pokemonId}.png`}
              alt={`Pokémon #${pokemonId}`}
              width={475}
              height={475}
              className="fade-in h-56 w-56 object-contain"
            />
            <span className="pixel text-av-ink-dim text-xs">
              #{String(pokemonId).padStart(3, "0")}
            </span>
          </>
        ) : (
          <span className="pixel text-av-ink-faint text-xs">
            HAZ CLIC PARA VER UN POKÉMON
          </span>
        )}
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setCuenta((c) => c + 1)}
          className={`${BTN} border-av-cyan text-av-cyan hover:bg-av-cyan hover:text-av-bg`}
        >
          +1
        </button>
        <button
          type="button"
          onClick={() => setCuenta(0)}
          className={`${BTN} border-av-ink-faint text-av-ink-dim hover:border-av-magenta hover:text-av-magenta`}
        >
          REINICIAR
        </button>
      </div>
    </section>
  );
}
