"use client";

import { createContext, useContext } from "react";

/**
 * Shared, mutable progress of the hero story.
 * Written by the autoplay timeline (GSAP), read by the 3D scene every frame —
 * never stored in React state, so the loop causes zero React re-renders.
 *
 * value: 0 → 7 (stage index, fractional during transitions; 7 ≡ 0 = loop return)
 * reduced: prefers-reduced-motion → stepped story, no movement
 * lite: low-power device → no idle motion, render only while morphing
 * pointer: normalised pointer position (-1…1) for subtle desktop parallax
 */
export type HeroProgress = {
  value: number;
  reduced: boolean;
  lite: boolean;
  pointer: { x: number; y: number };
};

/** Number of narrative stages (0 poster … 6 system). */
export const HERO_STAGE_COUNT = 7;
/** End of the loop axis: 7 is visually identical to 0 (poster re-formed). */
export const HERO_LOOP_END = HERO_STAGE_COUNT;

export function createHeroProgress(): HeroProgress {
  return { value: 0, reduced: false, lite: false, pointer: { x: 0, y: 0 } };
}

export const HeroProgressContext = createContext<HeroProgress | null>(null);

export function useHeroProgress() {
  const ctx = useContext(HeroProgressContext);
  if (!ctx) throw new Error("useHeroProgress must be used inside HeroProgressContext");
  return ctx;
}
