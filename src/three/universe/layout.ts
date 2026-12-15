/**
 * THE EVENT UNIVERSE — installation layout.
 *
 * One sculptural installation in which four event worlds live side by side on
 * floating platforms, tied together by ivory arches, a prussian ribbon, a
 * marble plinth and suspended spheres.
 *
 *  WIDE  (landscape): a cinematic panorama, left → right
 *        weddings · concerts · clubs · agencies (the reference composition).
 *  TALL  (portrait):  the same worlds re-stacked on two levels
 *        (concerts + clubs raised at the back, weddings + agencies in front),
 *        so every world stays large enough to read on a phone.
 *
 * World units; y = platform top of each world. +Z faces the camera.
 */
export const SECTOR_KEYS = ["weddings", "concerts", "clubs", "agencies"] as const;
export type SectorKey = (typeof SECTOR_KEYS)[number];

export type LayoutKey = "wide" | "tall";
export type Vec3 = [number, number, number];

export type UniverseLayout = {
  /** Origin of each world (platform top centre), in SECTOR_KEYS order. */
  worlds: Record<SectorKey, Vec3>;
  /** Uniform scale of each world. */
  worldScale: number;
  /** Shared sculptural elements. */
  decor: {
    plinth: Vec3;
    ribbon: Vec3[];
    discs: { pos: Vec3; r: [number, number] }[];
    rings: Vec3;
    spheres: { pos: Vec3; r: number; tone: "coral" | "prussian" | "ivory"; float: number }[];
    shadow: { pos: Vec3; size: [number, number] };
  };
};

export const LAYOUTS: Record<LayoutKey, UniverseLayout> = {
  wide: {
    worlds: {
      weddings: [-6.0, -0.2, 0.45],
      concerts: [-2.05, 0.25, -1.35],
      clubs: [2.15, 0.2, -1.05],
      agencies: [6.15, -0.3, 0.3],
    },
    worldScale: 1.18,
    decor: {
      plinth: [0.1, -1.02, 2.35],
      ribbon: [
        [-4.6, -1.32, 1.4],
        [-3.4, -1.44, 2.7],
        [-1.6, -1.34, 3.25],
        [-0.15, -1.07, 2.75],
        [0.75, -0.98, 1.85],
      ],
      discs: [
        { pos: [-5.5, -1.77, 1.7], r: [3.1, 1.6] },
        { pos: [3.5, -1.62, 2.7], r: [3.0, 1.25] },
        { pos: [-0.9, -1.87, 3.45], r: [1.9, 0.85] },
      ],
      rings: [7.3, 2.6, -2.9],
      spheres: [
        { pos: [-9.0, 3.6, -1.6], r: 0.58, tone: "coral", float: 0.7 },
        { pos: [0.05, 2.25, -0.4], r: 0.28, tone: "coral", float: 1.1 },
        { pos: [8.9, 2.9, -1.4], r: 0.22, tone: "coral", float: 0.9 },
        { pos: [8.05, 1.6, -0.3], r: 0.19, tone: "prussian", float: 1.3 },
        { pos: [-7.9, -0.95, 2.6], r: 0.22, tone: "prussian", float: 1.0 },
        { pos: [-3.75, -1.24, 2.7], r: 0.42, tone: "ivory", float: 0 },
        { pos: [2.55, -0.97, 3.0], r: 0.6, tone: "coral", float: 0 },
      ],
      shadow: { pos: [0, -1.97, 1.0], size: [21, 8] },
    },
  },
  tall: {
    worlds: {
      concerts: [-2.05, 2.55, -2.6],
      clubs: [2.15, 2.2, -2.3],
      weddings: [-2.2, -0.2, 0.9],
      agencies: [2.2, -0.35, 1.05],
    },
    worldScale: 0.98,
    decor: {
      plinth: [0.05, -1.45, 3.0],
      ribbon: [
        [-3.9, -1.7, 2.0],
        [-2.6, -1.8, 3.2],
        [-0.9, -1.7, 3.75],
        [0.5, -1.45, 3.3],
        [1.3, -1.2, 2.5],
      ],
      discs: [
        { pos: [-2.4, -1.85, 1.9], r: [2.4, 1.3] },
        { pos: [2.6, -1.85, 2.4], r: [2.2, 1.0] },
      ],
      rings: [4.35, 3.85, -3.8],
      spheres: [
        { pos: [-4.0, 5.9, -2.6], r: 0.5, tone: "coral", float: 0.7 },
        { pos: [0.1, 4.6, -2.8], r: 0.26, tone: "coral", float: 1.1 },
        { pos: [4.3, 4.3, -1.6], r: 0.18, tone: "prussian", float: 1.3 },
        { pos: [-4.1, 1.2, 0.6], r: 0.2, tone: "prussian", float: 1.0 },
        { pos: [-1.0, -1.45, 3.65], r: 0.36, tone: "ivory", float: 0 },
        { pos: [2.05, -1.2, 3.2], r: 0.52, tone: "coral", float: 0 },
      ],
      shadow: { pos: [0, -2.05, 1.2], size: [12, 8] },
    },
  },
};

/** Layout for a slot of the given aspect ratio (width / height). */
export function layoutFor(aspect: number): LayoutKey {
  return aspect >= 1.25 ? "wide" : "tall";
}
