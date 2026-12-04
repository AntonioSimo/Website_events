import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Rounded slab used for panels, tiles and cards (soft, premium edges). */
export function roundedBox(w: number, h: number, d: number, r: number, segments = 3) {
  return new RoundedBoxGeometry(w, h, d, segments, Math.min(r, d / 2, w / 2, h / 2));
}
