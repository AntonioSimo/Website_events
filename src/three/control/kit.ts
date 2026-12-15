"use client";

import { createContext, useContext } from "react";
import * as THREE from "three";

import { mixHex, palette, tones } from "@/lib/tokens";
import { createControlTextures } from "./textures";

/**
 * Materials of the two worlds. CHAOS: deep prussian lacquer, smoked glass,
 * dramatic coral glints. CONTROL: polished ivory plaster, sand, coral,
 * prussian bands — the same physical surfaces as sections 01–02.
 */
export function createControlKit(textureScale: number, aniso: number, lite: boolean) {
  const tex = createControlTextures(textureScale, aniso);
  const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);
  const mat = {
    // Dark world
    abyss: phys({ color: mixHex(palette.prussian, "#000000", 0.2), roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25 }),
    slate: phys({ color: palette.prussian, roughness: 0.42, clearcoat: 0.5, metalness: 0.1 }),
    deep: new THREE.MeshStandardMaterial({ color: tones.prussianDeep, roughness: 0.7 }),
    shard: phys({ color: mixHex(palette.prussian, palette.ivory, 0.12), roughness: 0.18, clearcoat: 1, metalness: 0.2 }),
    smoke: tex.smoke.map(
      (map, i) =>
        new THREE.MeshBasicMaterial({
          map,
          color: mixHex(tones.prussianDeep, palette.prussian, 0.35 + i * 0.2),
          transparent: true,
          depthWrite: false,
          opacity: 0.95,
        }),
    ),
    calendar: new THREE.MeshStandardMaterial({ map: tex.calendar, roughness: 0.6 }),
    ticket: new THREE.MeshStandardMaterial({ map: tex.ticket, roughness: 0.75, side: THREE.DoubleSide }),
    clock: new THREE.MeshStandardMaterial({ map: tex.clock, roughness: 0.4 }),
    screen: new THREE.MeshBasicMaterial({ map: tex.screen, toneMapped: false }),
    steel: new THREE.MeshStandardMaterial({ color: mixHex(palette.sand, palette.ivory, 0.3), roughness: 0.3, metalness: 0.75 }),
    // Bright world
    ivory: phys({ color: palette.ivory, roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.4 }),
    plaster: phys({ color: mixHex(palette.ivory, palette.sand, 0.35), roughness: 0.7, clearcoat: 0.1 }),
    sand: phys({ color: palette.sand, roughness: 0.6, clearcoat: 0.15 }),
    prussian: phys({ color: palette.prussian, roughness: 0.26, clearcoat: 0.85, clearcoatRoughness: 0.2 }),
    coral: phys({ color: palette.coral, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    panel: new THREE.MeshStandardMaterial({ map: tex.panel, roughness: 0.5 }),
    foliage: new THREE.MeshStandardMaterial({ color: mixHex(palette.sand, palette.coral, 0.14), roughness: 0.85, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: mixHex(palette.sand, palette.prussian, 0.42), roughness: 0.8 }),
    floor: new THREE.MeshStandardMaterial({ color: mixHex(palette.ivory, palette.sand, 0.25), roughness: 0.35, alphaMap: tex.floor, transparent: true, depthWrite: false }),
    // Light
    glowCoral: new THREE.MeshBasicMaterial({ color: palette.coral, map: tex.glow, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }),
    glowIvory: new THREE.MeshBasicMaterial({ color: palette.ivory, map: tex.glow, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }),
    neon: new THREE.MeshBasicMaterial({ color: palette.coral, toneMapped: false }),
  };
  return {
    mat,
    tex,
    lite,
    dispose() {
      Object.values(mat).forEach((m) => (Array.isArray(m) ? m.forEach((x) => x.dispose()) : m.dispose()));
      tex.dispose();
    },
  };
}

export type ControlKit = ReturnType<typeof createControlKit>;
export const ControlKitContext = createContext<ControlKit | null>(null);
export function useControlKit() {
  const k = useContext(ControlKitContext);
  if (!k) throw new Error("useControlKit must be used inside ControlKitContext");
  return k;
}
