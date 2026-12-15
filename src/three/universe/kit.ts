"use client";

import { createContext, useContext } from "react";
import * as THREE from "three";

import { mixHex, palette, tones } from "@/lib/tokens";
import { figureGeometry } from "@/three/geometries/sculpt";
import { createUniverseTextures } from "@/three/textures/universeTextures";

/**
 * Shared materials, textures and geometries of the installation.
 * One set per scene (created once, disposed on unmount) so every world uses
 * the same physically-coherent surfaces: plaster, marble, lacquer, brass.
 */
export function createKit(textureScale: number, maxAniso: number, lite: boolean) {
  const tex = createUniverseTextures(textureScale, maxAniso);
  const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);
  const glow = (color: string, opacity = 1) =>
    new THREE.MeshBasicMaterial({ color, map: tex.glow, transparent: true, opacity, depthWrite: false, toneMapped: false });

  const mat = {
    /** Polished ivory plaster — platforms, arches, columns. */
    ivory: phys({ color: palette.ivory, roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.45 }),
    /** Warmer plaster for undersides and sides (reads as shade, not grey). */
    plaster: phys({ color: mixHex(palette.ivory, palette.sand, 0.32), roughness: 0.7, clearcoat: 0.1 }),
    sand: phys({ color: palette.sand, roughness: 0.62, clearcoat: 0.15 }),
    marble: phys({ color: palette.ivory, map: tex.marble, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.18 }),
    /** Prussian lacquer — ribbon, club, pavilion frame. */
    prussian: phys({ color: palette.prussian, roughness: 0.26, clearcoat: 0.85, clearcoatRoughness: 0.22 }),
    prussianMatte: new THREE.MeshStandardMaterial({ color: tones.prussianDeep, roughness: 0.62 }),
    coral: phys({ color: palette.coral, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25 }),
    /** Brushed brass/champagne metal from sand. */
    brass: new THREE.MeshStandardMaterial({ color: mixHex(palette.sand, palette.coral, 0.12), roughness: 0.28, metalness: 0.85 }),
    steel: new THREE.MeshStandardMaterial({ color: mixHex(palette.sand, palette.ivory, 0.4), roughness: 0.32, metalness: 0.7 }),
    cloth: new THREE.MeshStandardMaterial({ color: palette.ivory, roughness: 0.92 }),
    /** Sculptural foliage — warm sand, never green. */
    foliage: new THREE.MeshStandardMaterial({ color: mixHex(palette.sand, palette.coral, 0.14), roughness: 0.85, flatShading: true }),
    bloom: new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: mixHex(palette.sand, palette.prussian, 0.42), roughness: 0.8 }),
    crowd: new THREE.MeshStandardMaterial({ color: tones.prussianDeep, roughness: 0.75 }),
    glass: phys({ color: mixHex(palette.prussian, palette.ivory, 0.35), roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }),
    sheer: new THREE.MeshStandardMaterial({ color: palette.ivory, roughness: 0.9, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    /** Light sources (not lit, not tone-mapped). */
    neonCoral: new THREE.MeshBasicMaterial({ color: palette.coral, toneMapped: false }),
    neonSoft: new THREE.MeshBasicMaterial({ color: tones.coralSoft, toneMapped: false }),
    flame: new THREE.MeshBasicMaterial({ color: mixHex(palette.ivory, palette.coral, 0.25), toneMapped: false }),
    exhibit: new THREE.MeshStandardMaterial({ map: tex.exhibit, roughness: 0.55 }),
    keynote: new THREE.MeshBasicMaterial({ map: tex.keynote, toneMapped: false }),
    dash: new THREE.MeshStandardMaterial({ map: tex.dash, roughness: 0.5 }),
    shadow: new THREE.MeshBasicMaterial({ map: tex.shadow, transparent: true, depthWrite: false, toneMapped: false }),
    glowCoral: glow(palette.coral, 0.85),
    glowWarm: glow(tones.coralSoft, 0.7),
    glowIvory: glow(palette.ivory, 0.8),
  };

  const geo = {
    figure: figureGeometry(false),
    figureUp: figureGeometry(true),
    plane: new THREE.PlaneGeometry(1, 1),
  };

  return {
    mat,
    geo,
    tex,
    lite,
    dispose() {
      Object.values(mat).forEach((m) => m.dispose());
      Object.values(geo).forEach((g) => g.dispose());
      tex.dispose();
    },
  };
}

export type Kit = ReturnType<typeof createKit>;

export const KitContext = createContext<Kit | null>(null);

export function useKit() {
  const kit = useContext(KitContext);
  if (!kit) throw new Error("useKit must be used inside KitContext");
  return kit;
}
