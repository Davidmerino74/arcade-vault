// Recortes de public/games/snake/fruits.png (fila pixel-art, y = 136, h = 160).
// Coordenadas tomadas de references/source-assets/snake-assets/sprites.js; los
// nombres del atlas original no coincidían con la hoja y se corrigieron tras
// comprobar visualmente cada recorte.
import type { FruitStyle } from "./snake-skins";
export type FruitSprite = {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
};
export const FRUITS_SRC = "/games/snake/fruits.png";
export const FRUITS: readonly FruitSprite[] = [
  { name: "apple", x: 34, y: 136, w: 110, h: 160 },
  { name: "banana", x: 186, y: 136, w: 150, h: 160 },
  { name: "pineapple", x: 378, y: 136, w: 110, h: 160 },
  { name: "grapes", x: 540, y: 136, w: 130, h: 160 },
  { name: "pumpkin", x: 712, y: 136, w: 130, h: 160 },
  { name: "turnip", x: 894, y: 136, w: 110, h: 160 },
  { name: "eggplant", x: 1066, y: 136, w: 110, h: 160 },
  { name: "strawberry", x: 1228, y: 136, w: 130, h: 160 },
  { name: "cherries", x: 1400, y: 136, w: 130, h: 160 },
  { name: "carrot", x: 1582, y: 136, w: 110, h: 160 },
  { name: "mushroom", x: 1734, y: 136, w: 150, h: 160 },
  { name: "broccoli", x: 1906, y: 136, w: 150, h: 160 },
  { name: "watermelon", x: 2068, y: 136, w: 170, h: 160 },
  { name: "pepper", x: 2250, y: 136, w: 140, h: 160 },
  { name: "kiwi", x: 2432, y: 136, w: 130, h: 160 },
  { name: "lemon", x: 2604, y: 136, w: 130, h: 160 },
  { name: "orange", x: 2786, y: 136, w: 110, h: 160 },
  { name: "peach", x: 2948, y: 136, w: 130, h: 160 },
  { name: "peanut", x: 3110, y: 136, w: 150, h: 160 },
  { name: "raspberry", x: 3302, y: 136, w: 110, h: 160 },
  { name: "tomato", x: 3454, y: 136, w: 150, h: 160 },
  { name: "fruit-bowl", x: 3637, y: 136, w: 130, h: 160 },
];
const OUTLINE = 9; // px de la hoja: ~1,5 px lógicos al dibujar la fruta
// Variante de un recorte para una skin. Devuelve un canvas con `pad` px de
// margen por lado; se genera una vez y el motor lo cachea.
export function tintSprite(
  sheet: HTMLImageElement,
  s: FruitSprite,
  style: Exclude<FruitStyle, { kind: "original" }>,
): { canvas: HTMLCanvasElement; pad: number } {
  const pad = style.kind === "outline" ? OUTLINE : 0;
  const canvas = document.createElement("canvas");
  canvas.width = s.w + pad * 2;
  canvas.height = s.h + pad * 2;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { canvas, pad };
  const blit = (dx: number, dy: number) =>
    ctx.drawImage(sheet, s.x, s.y, s.w, s.h, pad + dx, pad + dy, s.w, s.h);
  if (style.kind === "outline") {
    // Silueta desplazada en 8 direcciones, teñida, y el sprite encima.
    for (const dx of [-pad, 0, pad]) {
      for (const dy of [-pad, 0, pad]) blit(dx, dy);
    }
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = style.color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over";
    blit(0, 0);
    return { canvas, pad };
  }
  // Duotono: los brillos al tono claro, el resto al principal.
  blit(0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  const main = hexToRgb(style.main);
  const light = hexToRgb(style.light);
  for (let i = 0; i < d.length; i += 4) {
    const luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    [d[i], d[i + 1], d[i + 2]] = luma > 165 ? light : main;
  }
  ctx.putImageData(image, 0, 0);
  return { canvas, pad };
}
function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
