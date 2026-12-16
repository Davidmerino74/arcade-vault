import { SKIN_IDS, SKIN_NAMES, type SkinId } from "@/lib/games/skins";

type Props = { skin: SkinId; onSelect: (skin: SkinId) => void };

export function SkinPicker({ skin, onSelect }: Props) {
  return (
    <div className="gp-themer" role="group" aria-label="Skin del juego">
      <span className="label">SKIN</span>
      {SKIN_IDS.map((id) => (
        <button
          key={id}
          type="button"
          className={`swatch ${id}${id === skin ? " active" : ""}`}
          aria-pressed={id === skin}
          onClick={(e) => {
            // Con ratón se suelta el foco para que Espacio no lo reactive.
            if (e.detail > 0) e.currentTarget.blur();
            onSelect(id);
          }}
        >
          <span className="dot" aria-hidden="true"></span>
          {SKIN_NAMES[id]}
        </button>
      ))}
    </div>
  );
}
