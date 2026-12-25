import type { StyleSpecification, LayerSpecification } from "maplibre-gl";
import type { Theme } from "./themes";

export const allLayers = { water: true, park: true, forest: true, building: true, major: true, minor: true, paths: false, rail: true, airport: true };
export type Layers = typeof allLayers;

export function mapStyle(t: Theme, show: Layers, roads: number, route: number[][] = []): StyleSpecification {
  const fill = (id: string, layer: string, color: string): LayerSpecification =>
    ({ id, type: "fill", source: "osm", "source-layer": layer, paint: { "fill-color": color } });
  const road = (id: string, classes: string[], width: number, minzoom = 0): LayerSpecification => ({
    id, type: "line", source: "osm", "source-layer": "transportation", minzoom,
    filter: ["match", ["get", "class"], classes, true, false],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": t.road, "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 10, width * roads * 0.4, 16, width * roads * 4] },
  });
  return {
    version: 8,
    sources: {
      osm: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      route: { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route.length > 1 ? route : [] } } },
    },
    layers: [
      { id: "land", type: "background", paint: { "background-color": t.land } },
      ...(show.park ? [fill("park", "park", t.park)] : []),
      ...(show.water ? [fill("water", "water", t.water), { id: "river", type: "line", source: "osm", "source-layer": "waterway", paint: { "line-color": t.water, "line-width": show.major || show.minor ? 1.5 : 3.5 } } as LayerSpecification] : []),
      ...(show.forest ? [fill("forest", "landcover", t.park)] : []),
      ...(show.airport ? [{ id: "airport", type: "line", source: "osm", "source-layer": "aeroway", paint: { "line-color": t.road, "line-width": 3 } } as LayerSpecification] : []),
      ...(show.building ? [fill("building", "building", t.building)] : []),
      ...(show.minor ? [road("minor", ["minor", "service"], 0.5, 12)] : []),
      road("mid", ["secondary", "tertiary"], 1.1),
      ...(show.major ? [road("major", ["motorway", "trunk", "primary"], 1.9)] : []),
      ...(show.paths ? [road("paths", ["path", "track"], 0.25, 12)] : []),
      ...(show.rail ? [{ id: "rail", type: "line", source: "osm", "source-layer": "transportation", filter: ["==", ["get", "class"], "rail"], paint: { "line-color": t.road, "line-width": 1.2, "line-dasharray": [3, 2] } } as LayerSpecification] : []),
      ...(route.length > 1 ? [{ id: "route", type: "line", source: "route", layout: { "line-cap": "round" }, paint: { "line-color": t.ink, "line-width": 2.5, "line-dasharray": [1, 2] } } as LayerSpecification] : []),
    ],
  };
}
