export const VERSION = 1;

const kinds: Record<string, "string" | "number" | "boolean" | "object" | "array"> = {
  colors: "object", dims: "object", place: "object", show: "object", parts: "object", adj: "object", pins: "array", names: "array",
  size: "string", font: "string", layout: "string", note: "string", link: "string", title: "string", subtitle: "string", textColor: "string", district: "string", theme: "string", custom: "string", unit: "string",
  join: "boolean", star: "boolean", caps: "boolean", bold: "boolean", italic: "boolean", vignette: "boolean", bd: "boolean", bangla: "boolean", ask: "boolean",
  spacing: "number", scale: "number", subScale: "number", roads: "number", version: "number",
};

/** Keeps only known fields of the right type, so a bad link or old draft can't break the editor. */
export function cleanDesign(raw: unknown): Record<string, any> {
  const out: Record<string, any> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [key, value] of Object.entries(raw)) {
    const type = Array.isArray(value) ? "array" : typeof value;
    if (Object.hasOwn(kinds, key) && value !== null && kinds[key] === type) out[key] = value;
  }
  const num = Number.isFinite;
  if (out.pins) out.pins = out.pins.filter((p: any) => p && num(p.lat) && num(p.lng) && Math.abs(p.lat) <= 90 && typeof p.label === "string").slice(0, 100);
  if (out.place && !(num(out.place.lat) && num(out.place.lng) && num(out.place.zoom) && Math.abs(out.place.lat) <= 90)) delete out.place;
  if (out.dims && !(out.dims.w >= 500 && out.dims.w <= 8000 && out.dims.h >= 500 && out.dims.h <= 8000)) delete out.dims;
  if (out.colors && !["land", "water", "park", "road", "building", "ink"].every((c) => /^#[0-9a-f]{6}$/i.test(out.colors[c]))) delete out.colors;
  return out;
}
