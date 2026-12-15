/**
 * FROM CHAOS TO CONTROL — composition per format (world units, camera ≈ frontal).
 *
 *  SPLIT (landscape): dark world + CHAOS on the left, bright world + CONTROL
 *                     on the right; the shards stream left → right through
 *                     a vortex between the words (the reference composition).
 *  STACK (portrait):  CHAOS above in the dark storm, CONTROL below on the
 *                     bright plinth; the shards fall through the vortex.
 */
export type ControlLayoutKey = "split" | "stack";
type V3 = [number, number, number];

export type ControlLayout = {
  /** Word base centres (baseline, mid-depth). */
  chaos: V3;
  control: V3;
  /** Height of the capital letters. */
  capHeight: number;
  /** Vortex between the worlds (shards meet here). */
  mid: V3;
  spread: V3;
  /** Direction shards bulge towards while flying. */
  lift: V3;
  /** World groups (origin = word base centre) and their scale. */
  darkWorld: { pos: V3; scale: number };
  brightWorld: { pos: V3; scale: number };
  /** Region fitted into the DOM stage (centre + size on the z = 0 plane). */
  box: { cx: number; cy: number; w: number; h: number };
};

export const CONTROL_LAYOUTS: Record<ControlLayoutKey, ControlLayout> = {
  split: {
    chaos: [-4.15, 0, 0.4],
    control: [3.75, 0, 0.6],
    capHeight: 1.9,
    mid: [-0.3, 1.35, 1.5],
    spread: [2.2, 1.9, 1.8],
    lift: [0.5, 1.2, 0],
    darkWorld: { pos: [-4.15, 0, 0.4], scale: 1 },
    brightWorld: { pos: [3.75, 0, 0.6], scale: 1 },
    box: { cx: -0.45, cy: 1.45, w: 20, h: 5.6 },
  },
  stack: {
    chaos: [0, 4.15, 0],
    // In front of the (compressed) bright world so no prop overlaps the word.
    control: [0, 0, 1.35],
    capHeight: 1.08,
    mid: [0, 2.55, 1.4],
    spread: [3.2, 1.0, 1.6],
    lift: [1.4, 0.2, 0],
    darkWorld: { pos: [0.8, 4.15, 0], scale: 0.66 },
    brightWorld: { pos: [-0.55, 0, 0.6], scale: 0.62 },
    box: { cx: 0, cy: 2.55, w: 7.6, h: 8.2 },
  },
};

export function controlLayoutFor(aspect: number): ControlLayoutKey {
  // Portrait tablets get the stacked story too: side by side, it would be tiny.
  return aspect >= 1.5 ? "split" : "stack";
}
