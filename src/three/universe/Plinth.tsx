"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { lerp } from "@/animations/core/math";
import { useUniverse } from "@/animations/universe/universeStore";
import { mixHex, palette, tones } from "@/lib/tokens";
import { PLINTH, SECTORS } from "./layout";

/** Terrace tops per sector: ivory venue, sand stage, prussian club, warm ivory pavilion. */
const TOPS: Record<string, string> = {
  weddings: palette.ivory,
  concerts: palette.sand,
  clubs: palette.prussian,
  agencies: mixHex(palette.ivory, palette.sand, 0.45),
};
const EDGE_IDLE = new THREE.Color(mixHex(palette.sand, palette.prussian, 0.25));
const EDGE_FOCUS = new THREE.Color(palette.coral);

/**
 * The sculpture's base: a dark prussian disc carrying four stepped wedges,
 * each with a fine edge arc that lights up coral when its sector is focused.
 */
export function Plinth() {
  const store = useUniverse();
  const edges = useRef<(THREE.Mesh | null)[]>([]);
  const wedges = useMemo(
    () =>
      SECTORS.map((s) => {
        const h = PLINTH.base + s.height;
        const start = s.theta - Math.PI / 4 + PLINTH.gap / 2;
        const len = Math.PI / 2 - PLINTH.gap;
        return {
          s,
          h,
          geo: new THREE.CylinderGeometry(PLINTH.radius, PLINTH.radius, h, 48, 1, false, start, len),
          // RingGeometry lies in XY; after rotating -90° on X its angle φ = θ - 90°.
          edge: new THREE.RingGeometry(PLINTH.radius - 0.11, PLINTH.radius - 0.03, 48, 1, start - Math.PI / 2, len),
          mat: new THREE.MeshPhysicalMaterial({
            color: TOPS[s.key],
            roughness: s.key === "clubs" ? 0.35 : 0.7,
            clearcoat: s.key === "clubs" ? 0.6 : 0.15,
            clearcoatRoughness: 0.4,
          }),
          edgeMat: new THREE.MeshBasicMaterial({ color: EDGE_IDLE.clone(), toneMapped: false }),
        };
      }),
    [],
  );

  useFrame((_, dt) => {
    const k = 1 - Math.pow(0.001, dt);
    wedges.forEach((w, i) => {
      const target = store.focus === i ? EDGE_FOCUS : EDGE_IDLE;
      w.edgeMat.color.lerp(target, store.reduced ? 1 : k);
      const m = edges.current[i];
      if (m) m.position.y = w.s.height + 0.004 + lerp(0, 0.01, store.focus === i ? 1 : 0);
    });
  });

  return (
    <group>
      <mesh position={[0, -PLINTH.base - 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[PLINTH.radius + 0.1, PLINTH.radius + 0.16, 0.1, 96]} />
        <meshPhysicalMaterial color={palette.prussian} roughness={0.4} clearcoat={0.5} />
      </mesh>
      <mesh position={[0, -PLINTH.base - 0.15, 0]}>
        <cylinderGeometry args={[PLINTH.radius + 0.22, PLINTH.radius - 0.3, 0.08, 96]} />
        <meshStandardMaterial color={tones.prussianDeep} roughness={0.6} />
      </mesh>
      {wedges.map((w, i) => (
        <group key={w.s.key}>
          <mesh geometry={w.geo} material={w.mat} position={[0, -PLINTH.base + w.h / 2, 0]} receiveShadow castShadow />
          <mesh
            ref={(el) => void (edges.current[i] = el)}
            geometry={w.edge}
            material={w.edgeMat}
            rotation-x={-Math.PI / 2}
            position={[0, w.s.height + 0.004, 0]}
          />
        </group>
      ))}
    </group>
  );
}
