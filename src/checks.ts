const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

export type Design = { ink: string; land: string; road: string; title: string; note: string; width: number; height: number; zoom: number; minor: boolean; qr: boolean; pins: { label: string }[] };

export function checkDesign(d: Design): string[] {
  const out: string[] = [];
  const short = Math.min(d.width, d.height), long = Math.max(d.width, d.height);
  if (contrast(d.ink, d.land) < 4.5) out.push("Text is hard to read. Choose a text color that contrasts more with the background.");
  if (contrast(d.road, d.land) < 3) out.push("Roads are faint. Try a road color that stands out more.");
  if (!d.title.trim()) out.push("The poster has no title.");
  if (d.title.length > 18) out.push("The title is long. Shorten it or lower the title size.");
  if (d.note.length > 45) out.push("The message is long and may be small in print.");
  if (Math.min(short / 8.27, long / 11.69) < 150) out.push("This size may look soft on A4. Choose a larger size.");
  // QR is 11% of the short side; on A4 (210 mm wide) that is about 23 mm.
  if (d.qr && d.height / d.width < 0.7) out.push("On wide posters the QR code prints small. Test it with your phone.");
  if (d.minor && d.zoom < 11) out.push("The map is very dense. Zoom in or hide small roads.");
  if (d.pins.some((p) => !p.label.trim())) out.push("A pin has no label.");
  return out;
}
