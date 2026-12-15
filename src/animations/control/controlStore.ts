"use client";

import { createContext, useContext } from "react";

import { gsap } from "@/animations/core/motion";

/**
 * SECTION 03 — FROM CHAOS TO CONTROL: shared mutable state.
 * GSAP writes the story values; the 3D scene reads them every frame
 * (no React re-renders while things move).
 */
export type ControlStore = {
  /** 0 → 1 the CHAOS letters crack open (seams, jitter, glow in the cracks). */
  crack: number;
  /** 0 → 1 CHAOS shards detach and fly into the vortex. */
  flight: number;
  /** 0 → 1 CONTROL shards leave the vortex and land in place. */
  assemble: number;
  /** 0 → 1 the environment turns from dark/unstable to bright/structured. */
  env: number;
  /** 0 → 1 CONTROL fuses into one solid piece; the platform UI locks in. */
  lock: number;
  pointer: { x: number; y: number };
  reduced: boolean;
  lite: boolean;
  invalidate: () => void;
};

export function createControlStore(): ControlStore {
  return { crack: 0, flight: 0, assemble: 0, env: 0, lock: 0, pointer: { x: 0, y: 0 }, reduced: false, lite: false, invalidate: () => {} };
}

/**
 * Reduced motion: one static frame that tells the whole story at once —
 * CHAOS cracked and breaking off, fragments mid-stream, CONTROL standing solid.
 */
export function stillControl(store: ControlStore) {
  Object.assign(store, { crack: 1, flight: 0.3, assemble: 1, env: 0.85, lock: 1 });
  store.invalidate();
}

export function resetControl(store: ControlStore) {
  Object.assign(store, { crack: 0, flight: 0, assemble: 0, env: 0, lock: 0 });
  store.invalidate();
}

/**
 * The cinematic sequence (≈ 9.5 s), played once each time the section is
 * entered. Timing lives here only.
 *
 *  0.0  CHAOS stands, solid but unstable (dark world alive)
 *  1.4  the letters crack
 *  2.6  shards detach — right-most first — and stream into the vortex
 *  3.6  the light shifts: dark → bright
 *  4.4  CONTROL shards emerge from the vortex and land, left → right
 *  8.0  CONTROL fuses solid; the platform UI locks in; the message holds
 */
export const CONTROL_TIMING = { crackAt: 1.4, flightAt: 2.6, envAt: 3.6, assembleAt: 4.4, lockAt: 8.0 } as const;

export function buildControlTimeline(store: ControlStore) {
  const T = CONTROL_TIMING;
  const tl = gsap.timeline({ paused: true, onUpdate: () => store.invalidate() });
  tl.set(store, { crack: 0, flight: 0, assemble: 0, env: 0, lock: 0 }, 0)
    .to(store, { crack: 1, duration: 1.5, ease: "power2.in" }, T.crackAt)
    .to(store, { flight: 1, duration: 3.4, ease: "none" }, T.flightAt)
    .to(store, { env: 1, duration: 3.6, ease: "power2.inOut" }, T.envAt)
    .to(store, { assemble: 1, duration: 3.7, ease: "none" }, T.assembleAt)
    .to(store, { lock: 1, duration: 1.4, ease: "power3.out" }, T.lockAt);
  return tl;
}

export const ControlContext = createContext<ControlStore | null>(null);

export function useControl() {
  const ctx = useContext(ControlContext);
  if (!ctx) throw new Error("useControl must be used inside ControlContext");
  return ctx;
}
