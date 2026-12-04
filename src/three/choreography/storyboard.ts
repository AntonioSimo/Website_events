import { defineKeyframes } from "@/animations/core/keyframes";
import { easeInOutQuint } from "@/animations/core/math";
import { CALENDAR } from "@/three/textures/proceduralTextures";

/**
 * STORYBOARD — the 3D half of the hero narrative.
 * Axis: shared hero progress (0 → 7, time-driven autoplay). Integers are "hold" poses:
 *   0 POSTER · 1 TICKET · 2 PASS · 3 HEADPHONES · 4 VENUE · 5 BOOKING · 6 SYSTEM
 *   (7 ≡ 0: the loop-return transition re-forms the poster)
 * Transitions happen between ~k+0.15 and ~k+0.85, leaving rest poses around
 * each integer so every object can be read clearly.
 *
 * Composition space: the whole story fits a ~4.8 × 4.6 box centred at 0,0
 * (HeroComposition scales that box into the DOM "visual slot").
 */
export const COMPOSITION_SIZE = { w: 4.8, h: 4.6 } as const;

const PI = Math.PI;

/** Texture indices of the morphing sheet. */
export const SHEET_TEX = { poster: 0, ticket: 1, band: 2, leather: 3, floral: 4, metal: 5 } as const;

export const SHEET_BASE = {
  w: 2.8, h: 3.92, fold: 0, vf: 0.5, wrap: 0, wave: 1, curl: 1.3, tex: 0,
  x: 0.1, y: 0.12, z: 0, rx: 0.06, ry: -0.42, rz: -0.12, s: 1,
  rough: 0.82, metal: 0, idle: 1,
};
export type SheetState = typeof SHEET_BASE;

/** The single morphing sheet: poster → ticket → wristband → headband → arch → ring. */
export const SHEET_KEYS = defineKeyframes<SheetState>(SHEET_BASE, [
  { at: 0 },
  { at: 0.12 },
  // 01→02 fold the poster in half, then re-cut it to ticket proportions while it reprints
  { at: 0.5, fold: PI, wave: 0.25, curl: 0.45, rx: 0.12, ry: -0.12, rz: -0.02, y: 0.05 },
  { at: 0.88, w: 4.0, h: 1.53, vf: 1, tex: 1, wave: 0, curl: 0.28, rx: -0.08, ry: -0.32, rz: 0.19, x: 0.1, y: -0.05 },
  { at: 1.12 },
  // 02→03 stretch into a fabric strip, then close the loop
  { at: 1.45, w: 6.9, h: 0.72, tex: 2, wrap: 0.7, curl: 0, rx: 0.1, ry: -0.1, rz: 0.08, rough: 0.74 },
  { at: 1.88, wrap: 6.06, rx: 0.52, ry: 0.32, rz: -0.24, x: 0, y: 0.1, ease: easeInOutQuint },
  { at: 2.12 },
  // 03→04 the loop opens into an arc and stands up: the headband
  { at: 2.5, wrap: 4.7, w: 5.4, h: 0.46, tex: 2.55, rx: -0.75, ry: 0.42, rz: -0.08, y: 0.45 },
  { at: 2.88, wrap: 3.55, w: 4.35, h: 0.36, tex: 3, rx: -PI / 2, ry: 0.5, rz: 0, y: 1.05, rough: 0.5 },
  { at: 3.12 },
  // 04→05 the headband widens into the wedding arch behind the table
  { at: 3.62, wrap: PI, w: 5.9, h: 0.38, tex: 4, rx: -PI / 2 + 0.34, ry: 0, y: 1.55, z: -0.75, x: 0, rough: 0.86 },
  { at: 4.12 },
  // 05→06 the arch shrinks into a calendar binder ring
  { at: 4.55, w: 2.0, h: 0.12, wrap: 5.0, tex: 5, x: -0.4, y: 1.5, z: 0.25, rx: 0, ry: 0, rz: PI / 2, metal: 0.75, rough: 0.35 },
  { at: 4.85, w: 0.95, h: 0.075, wrap: 6.15, x: -0.42, y: CALENDAR.panelH / 2, z: 0.16 },
  { at: 5.12 },
  { at: 5.4, s: 0 },
  // 07→01 loop return: while hidden, reset to the poster pose, then the
  // poster re-forms (spinning in) as the dashboard folds away. 7 ≡ 0.
  { at: 6.2 },
  { at: 6.26, ...SHEET_BASE, s: 0, ry: -1.35, rz: 0.28, y: -0.35, curl: 0.4 },
  { at: 7, ...SHEET_BASE },
]);

/** Back-face colour per sheet stage (paper back, fabric inside, cushion…). */
export const SHEET_BACK_COLORS = ["paper", "paper", "bandInside", "sand", "sand", "sand"] as const;
