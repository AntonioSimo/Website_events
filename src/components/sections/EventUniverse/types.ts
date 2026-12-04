import type { SectorKey } from "@/three/universe/layout";

export type UniverseCopy = {
  eyebrow: string;
  headline: [[string, string], [string, string]];
  subtitle: string;
  sceneLabel: string;
  illustrative: string;
  sectorsLabel: string;
  sectors: Record<SectorKey, { name: string; text: string; action: string }>;
};
