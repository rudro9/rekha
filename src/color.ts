import type { Theme } from "./themes";
export const noAdjust = { brightness: 0, contrast: 0, saturation: 0, hue: 0, warmth: 0, invert: false, grayscale: false };
export type Adjust = typeof noAdjust;

export function adjust(t: Theme, a: Adjust): Theme {
  const fix = (hex: string) => {
    let c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    if (a.invert) c = c.map((v) => 1 - v);
    const [r, g, b] = c;
    const y = 0.213 * r + 0.715 * g + 0.072 * b;
    const cos = Math.cos((a.hue * Math.PI) / 180), sin = Math.sin((a.hue * Math.PI) / 180);
    const sat = a.grayscale ? 0 : 1 + a.saturation / 100;
    c = [
      y + (r - y) * cos + (-0.213 * r - 0.715 * g + 0.928 * b) * sin,
      y + (g - y) * cos + (0.143 * r + 0.14 * g - 0.283 * b) * sin,
      y + (b - y) * cos + (-0.787 * r + 0.715 * g + 0.072 * b) * sin,
    ].map((v, i) => {
      v = y + (v - y) * sat;
      v = (v - 0.5) * (1 + a.contrast / 100) + 0.5 + a.brightness / 200;
      return v + ([1, 0, -1][i] * a.warmth) / 500;
    });
    return "#" + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
  };
  return { name: t.name, land: fix(t.land), water: fix(t.water), park: fix(t.park), road: fix(t.road), building: fix(t.building), ink: fix(t.ink) };
}
