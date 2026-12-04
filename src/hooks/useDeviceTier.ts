"use client";

import { useMemo } from "react";

export type DeviceTier = "high" | "medium" | "low";

export type QualitySettings = {
  tier: DeviceTier;
  dpr: [number, number];
  /** Subdivisions of the morphing sheet (x, y). */
  sheetSegments: [number, number];
  textureScale: number;
  antialias: boolean;
};

/** Heuristic capability tier. PerformanceMonitor refines DPR at runtime. */
export function detectTier(): DeviceTier {
  if (typeof navigator === "undefined") return "medium";
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 500;
  if (cores <= 4 || mem <= 2) return "low";
  if (coarse || small) return "medium";
  return "high";
}

export function qualityFor(tier: DeviceTier): QualitySettings {
  switch (tier) {
    case "high":
      return { tier, dpr: [1, 2], sheetSegments: [180, 72], textureScale: 1, antialias: true };
    case "medium":
      return { tier, dpr: [1, 1.75], sheetSegments: [120, 48], textureScale: 0.75, antialias: true };
    default:
      return { tier, dpr: [1, 1.25], sheetSegments: [80, 32], textureScale: 0.6, antialias: false };
  }
}

export function useDeviceTier(): QualitySettings {
  return useMemo(() => qualityFor(detectTier()), []);
}
