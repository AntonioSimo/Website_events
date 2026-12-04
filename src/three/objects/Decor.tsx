"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { lerp, smoothstep } from "@/animations/core/math";
import { useHeroProgress } from "@/animations/hero/heroProgress";
import { mixHex, palette } from "@/lib/tokens";

/**
 * Signature decor from the approved reference: a fine orbit line and a few
 * spheres in the brand palette. They drift slowly with the story so the
 * composition never feels static, and settle back for the dashboard.
 */
const SPHERES = [
  { r: 0.62, color: palette.coral, pos: [1.75, 1.75, -2.2], drift: 0.25, rough: 0.6 },
  { r: 0.3, color: palette.prussian, pos: [2.45, 0.55, -0.6], drift: -0.35, rough: 0.35 },
  { r: 0.24, color: mixHex(palette.ivory, palette.sand, 0.4), pos: [-1.8, -0.85, 0.6], drift: 0.3, rough: 0.55 },
  { r: 0.1, color: mixHex(palette.ivory, palette.sand, 0.3), pos: [1.95, -1.75, 0.8], drift: -0.4, rough: 0.55 },
] as const;

export function Decor({ shadow }: { shadow: THREE.Texture }) {
  const store = useHeroProgress();
  const spheres = useRef<(THREE.Mesh | null)[]>([]);
  const orbit = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const orbitMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: mixHex(palette.coral, palette.sand, 0.35), roughness: 0.4, metalness: 0.4 }),
    [],
  );

  useFrame(({ clock }) => {
    const p = store.value;
    const t = store.reduced || store.lite ? 0 : clock.elapsedTime;
    // Loop return (6→7) eases every stage-dependent offset back to its start.
    const back = 1 - smoothstep(6.15, 6.95, p);
    // Calm down during the data-heavy stages so UI reads cleanly.
    const calm = smoothstep(4.1, 4.9, p) * back;
    SPHERES.forEach((s, i) => {
      const m = spheres.current[i];
      if (!m) return;
      const a = (p % 7) * s.drift * back + t * 0.12 * s.drift;
      m.position.set(
        s.pos[0] + Math.sin(a) * 0.35 + calm * (i === 2 ? -0.5 : 0.35),
        s.pos[1] + Math.cos(a * 1.3) * 0.25 + Math.sin(t * 0.7 + i) * 0.04,
        s.pos[2] - calm * 0.8,
      );
    });
    if (orbit.current) {
      orbit.current.rotation.set(1.22 + Math.sin(p * 0.4 * back) * 0.08, 0.28 + p * 0.06 * back, -0.38 + t * 0.01);
      orbit.current.scale.setScalar(lerp(1, 1.3, calm));
      orbit.current.position.z = lerp(0, -2.4, calm);
    }
    if (shadowRef.current) {
      // Fake contact shadow: tighter for small objects (wristband), wide for venue/dashboard.
      const wide = (smoothstep(3.1, 3.6, p) * 0.35 + smoothstep(4.6, 5.4, p) * 0.25) * back;
      const narrow = smoothstep(1.4, 1.9, p) * (1 - smoothstep(2.6, 3.0, p));
      shadowRef.current.scale.set(4.4 * (1 + wide - narrow * 0.35), 1.3 * (1 + wide), 1);
    }
  });

  return (
    <group>
      <mesh ref={orbit} material={orbitMat}>
        <torusGeometry args={[2.75, 0.009, 6, 220]} />
      </mesh>
      {SPHERES.map((s, i) => (
        <mesh key={i} ref={(el) => void (spheres.current[i] = el)} position={s.pos as unknown as THREE.Vector3Tuple}>
          <sphereGeometry args={[s.r, 48, 32]} />
          <meshPhysicalMaterial color={s.color} roughness={s.rough} clearcoat={i === 1 ? 0.6 : 0.1} clearcoatRoughness={0.4} />
        </mesh>
      ))}
      <mesh ref={shadowRef} position={[0.1, -2.45, -0.3]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
