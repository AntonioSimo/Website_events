/**
 * TEMPORARY WORDMARK — the final brand name is not decided yet.
 * Change it here and it updates everywhere (wordmark, metadata, 3D artwork).
 */
export const BRAND_NAME = "BRAND";

/** Number of narrative stages in the hero 3D story. */
export const HERO_STAGES = [
  "poster",
  "ticket",
  "pass",
  "headphones",
  "venue",
  "booking",
  "system",
] as const;

export type HeroStage = (typeof HERO_STAGES)[number];
