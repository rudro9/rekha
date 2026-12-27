import type { Theme } from "./themes";

export type Poster = {
  theme: Theme; title: string; subtitle: string; coords: string; note: string; credit: string;
  font: string; textColor: string; caps: boolean; bold: boolean; italic: boolean; spacing: number; scale: number; subScale: number;
  parts: { subtitle: boolean; divider: boolean; coordinates: boolean };
  layout: string; vignette: boolean; qr: HTMLImageElement | null;
  pins: { x: number; y: number; label: string }[];
  /** Output pixels per on-screen pixel. */
  k: number;
};

export const NAME_FACE = 'Anton, "Noto Sans Bengali", sans-serif';

/** Draws everything above the map. The preview and every export both call this. */
export function drawPoster(g: CanvasRenderingContext2D, W: number, H: number, p: Poster) {
  const { theme, k } = p;
  const U = Math.min(W, H), ink = p.textColor || theme.ink;
  const face = `"${p.font}", "Noto Serif Bengali", serif`;
  const up = (v: string) => (p.caps ? v.toUpperCase() : v);
  g.textAlign = "center";
  g.lineJoin = "round";
  for (const pin of p.pins) {
    g.beginPath();
    g.arc(pin.x, pin.y, 7 * k, 0, Math.PI * 2);
    g.fillStyle = theme.ink; g.fill();
    g.lineWidth = 3 * k; g.strokeStyle = theme.land; g.stroke();
    g.font = `700 ${14 * k}px ${face}`;
    g.lineWidth = 4 * k; g.strokeText(pin.label, pin.x, pin.y - 14 * k);
    g.fillText(pin.label, pin.x, pin.y - 14 * k);
  }
  const top = p.layout === "Top title", framed = p.layout === "Framed", named = p.layout === "River of your name";
  if (named) {
    const cover = document.createElement("canvas");
    cover.width = W; cover.height = H;
    const q = cover.getContext("2d")!;
    q.fillStyle = theme.land;
    q.fillRect(0, 0, W, H);
    q.textAlign = "center";
    q.font = `900 100px ${NAME_FACE}`;
    const size = Math.min((W * 0.9 * 100) / Math.max(q.measureText(up(p.title)).width, 1), H * 0.45);
    q.font = `900 ${size}px ${NAME_FACE}`;
    const m = q.measureText(up(p.title));
    const y = H * 0.44 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    q.globalCompositeOperation = "destination-out";
    q.fillStyle = "#000";
    q.fillText(up(p.title), W / 2, y);
    q.globalCompositeOperation = "source-over";
    q.strokeStyle = ink; q.lineWidth = W * 0.003;
    q.strokeText(up(p.title), W / 2, y);
    g.drawImage(cover, 0, 0);
  } else if (p.layout === "Solid band") {
    g.fillStyle = theme.land;
    g.fillRect(0, H - U * 0.3, W, U * 0.3);
  } else {
    const fade = g.createLinearGradient(0, H * (top ? 0.38 : 0.62), 0, H * (top ? 0.14 : 0.86));
    fade.addColorStop(0, theme.land + "00");
    fade.addColorStop(1, theme.land);
    g.fillStyle = fade;
    g.fillRect(0, top ? 0 : H * 0.62, W, H * 0.38);
  }
  if (framed) {
    g.strokeStyle = theme.land; g.lineWidth = U * 0.08; g.strokeRect(0, 0, W, H);
    g.strokeStyle = theme.ink; g.lineWidth = U * 0.004; g.strokeRect(U * 0.045, U * 0.045, W - U * 0.09, H - U * 0.09);
  }
  if (p.vignette) {
    const v = g.createRadialGradient(W / 2, H / 2, U * 0.35, W / 2, H / 2, Math.hypot(W, H) / 2);
    v.addColorStop(0, "#0000"); v.addColorStop(1, "#000a");
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  const Y = top ? U * 0.31 : framed ? H - U * 0.05 : H;
  g.fillStyle = ink;
  const text = (s: string, size: number, y: number, weight = 400, spacing = 0) => {
    // Letter spacing would pull Bangla letters apart.
    g.letterSpacing = /[\u0980-\u09ff]/.test(s) ? "0px" : `${U * size * spacing}px`;
    g.font = `${p.italic ? "italic " : ""}${weight} ${U * size}px ${face}`;
    g.fillText(s, W / 2, y, W * 0.9);
    g.letterSpacing = "0px";
  };
  const lift = p.note ? U * 0.045 : 0;
  if (!named) text(up(p.title), 0.1 * p.scale, Y - U * 0.175 - lift, p.bold ? 700 : 400, p.spacing);
  if (p.parts.divider) g.fillRect(W / 2 - U * 0.07, Y - U * 0.145 - lift, U * 0.14, U * 0.004);
  if (p.parts.subtitle) text(up(p.subtitle), 0.035 * p.subScale, Y - U * 0.1 - lift);
  if (p.note) text(p.note, 0.028, Y - U * 0.095);
  if (p.parts.coordinates) text(p.coords, 0.024, Y - U * 0.055);
  const pad = U * (framed ? 0.065 : 0.02);
  g.font = `${U * 0.011}px system-ui, sans-serif`;
  g.textAlign = "left"; g.fillText("© 2026 Rekha · rekha-rv.vercel.app", pad, H - pad);
  g.textAlign = "right"; g.fillText(p.credit, W - pad, H - pad);
  if (p.qr) g.drawImage(p.qr, W - U * 0.176, H - U * 0.198, U * 0.11, U * 0.11);
}
