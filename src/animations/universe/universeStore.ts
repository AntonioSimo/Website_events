"use client";

import { createContext, useContext } from "react";

/**
 * Shared mutable state of the Event Universe installation.
 * Written by DOM events (pointer, scroll, label hover/click), read by the 3D
 * scene every frame — no React re-renders while things move.
 */
export type UniverseStore = {
  /** 0 → 1 while the section crosses the viewport (visual parallax only). */
  scroll: number;
  pointer: { x: number; y: number };
  /** Sector highlighted by hover/focus (-1 none). */
  focus: number;
  /** Sector the camera glides towards after a click (-1 none). */
  target: number;
  /** performance.now() until which `target` is held. */
  targetUntil: number;
  reduced: boolean;
  lite: boolean;
  /** Ask a demand-rendered scene for a new frame. */
  invalidate: () => void;
};

export function createUniverseStore(): UniverseStore {
  return {
    scroll: 0,
    pointer: { x: 0, y: 0 },
    focus: -1,
    target: -1,
    targetUntil: 0,
    reduced: false,
    lite: false,
    invalidate: () => {},
  };
}

export const UniverseContext = createContext<UniverseStore | null>(null);

export function useUniverse() {
  const ctx = useContext(UniverseContext);
  if (!ctx) throw new Error("useUniverse must be used inside UniverseContext");
  return ctx;
}

/** Highlight a sector (hover / keyboard focus). */
export function focusSector(store: UniverseStore, index: number) {
  store.focus = index;
  store.invalidate();
}

/** Bring a sector's world closer for a few seconds, then return to the full panorama. */
export function turnToSector(store: UniverseStore, index: number, holdMs = 8000) {
  store.target = index;
  store.targetUntil = performance.now() + holdMs;
  store.invalidate();
}
