/**
 * THE EVENT UNIVERSE — installation layout.
 * One circular plinth split into four terrace "wedges" around a central core.
 * Angles follow three.js cylinder convention: θ = 0 points to +Z (camera side).
 * Back sectors sit higher (amphitheatre) so all four read from one viewpoint.
 */
export const SECTOR_KEYS = ["weddings", "concerts", "clubs", "agencies"] as const;
export type SectorKey = (typeof SECTOR_KEYS)[number];

const D = Math.PI / 180;

export type SectorDef = {
  key: SectorKey;
  /** Centre angle of the wedge. */
  theta: number;
  /** Terrace top height. */
  height: number;
  /** Distance of the sector's scene from the centre. */
  radius: number;
  /** Label anchor height above the terrace. */
  labelY: number;
};

export const SECTORS: SectorDef[] = [
  { key: "weddings", theta: -45 * D, height: 0.0, radius: 2.05, labelY: 1.05 },
  { key: "concerts", theta: -135 * D, height: 0.7, radius: 2.05, labelY: 2.55 },
  { key: "clubs", theta: 45 * D, height: 0.18, radius: 2.05, labelY: 1.45 },
  { key: "agencies", theta: 135 * D, height: 0.42, radius: 2.05, labelY: 2.25 },
];

export const PLINTH = { radius: 3.45, base: 0.35, gap: 2.2 * D } as const;

/** World-space bounding box of the installation (for fitting into the DOM slot). */
export const UNIVERSE_SIZE = { w: 9.0, h: 6.9 } as const;

export function sectorPosition(s: SectorDef): [number, number, number] {
  return [Math.sin(s.theta) * s.radius, s.height, Math.cos(s.theta) * s.radius];
}
