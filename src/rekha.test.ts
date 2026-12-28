import { describe, expect, it } from "vitest";
import { checkDesign, contrast, type Design } from "./checks";
import { cleanDesign } from "./document";
import { cities, cityOfDay, directions, likeness } from "./puzzle";
import { fromFile, toFile } from "./projectStore";
import { parseCoords, remember } from "./search";

const good: Design = { ink: "#000000", land: "#ffffff", road: "#000000", title: "Dhaka", note: "", width: 2400, height: 3200, zoom: 12, minor: true, qr: false, pins: [] };

describe("coordinates", () => {
  it("reads latitude and longitude", () => expect(parseCoords("23.76, 90.39")).toEqual({ lat: 23.76, lon: 90.39 }));
  it("rejects names and impossible values", () => {
    expect(parseCoords("Dhaka")).toBeNull();
    expect(parseCoords("120, 10")).toBeNull();
  });
});

describe("design checks", () => {
  it("measures contrast", () => expect(contrast("#000000", "#ffffff")).toBeCloseTo(21));
  it("passes a clear design", () => expect(checkDesign(good)).toEqual([]));
  it("flags faint text and unlabeled pins", () => expect(checkDesign({ ...good, ink: "#eeeeee", pins: [{ label: "" }] })).toHaveLength(2));
});

describe("recent places", () => {
  const hit = { lat: "0", lon: "0", display_name: "x" };
  it("keeps favorites and six recent places", () => {
    let list = [{ label: "home", hit, fav: true }];
    for (let i = 0; i < 9; i++) list = remember(list, { label: `p${i}`, hit }) as typeof list;
    expect(list).toHaveLength(7);
    expect(list.some((x) => x.label === "home")).toBe(true);
  });
});

describe("loading a design", () => {
  it("drops unknown, wrong and out-of-range values", () => {
    const out = cleanDesign({ title: 5, note: "hi", evil: 1, dims: { w: 1e9, h: 1e9 }, pins: [{ lat: 1, lng: 2, label: "a" }, { lat: 999, lng: 0, label: "b" }] });
    expect(out).toEqual({ note: "hi", pins: [{ lat: 1, lng: 2, label: "a" }] });
  });
});

describe("project files", () => {
  it("round-trips a design", () => {
    const file = toFile({ id: "1", name: "Home", updated: 0, thumb: "", design: { note: "hi" } });
    expect(fromFile(file)).toEqual({ name: "Home", design: { note: "hi" } });
  });
  it("rejects other files", () => expect(() => fromFile('{"name":"x"}')).toThrow());
});

describe("play", () => {
  it("shows every city before repeating", () => expect(new Set(Array.from({ length: cities.length }, (_, i) => cityOfDay(i)[0])).size).toBe(cities.length));
  it("treats a rotated street grid as alike", () => {
    const a = directions([[[0, 0], [1, 0]], [[0, 0], [0, 1]]]);
    const b = directions([[[0, 0], [0.7071, 0.7071]], [[0, 0], [-0.7071, 0.7071]]]);
    expect(likeness(a, b)).toBeGreaterThan(95);
  });
});
