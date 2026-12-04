"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import { mixHex, palette } from "@/lib/tokens";

/** Hero motifs carried over: a fine orbit line and floating palette spheres, plus the floating shadow. */
const SPHERES = [
  { r: 0.55, color: palette.coral, pos: [-4.3, 1.5, -2.4], s: 0.5 },
  { r: 0.3, color: palette.prussian, pos: [4.3, 1.7, -1.2], s: -0.6 },
  { r: 0.19, color: mixHex(palette.ivory, palette.sand, 0.4), pos: [3.6, -0.2, 2.6], s: 0.7 },
  { r: 0.1, color: palette.coral, pos: [-3.9, 0.5, 2.3], s: -0.8 },
] as const;

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, palette.prussian + "55");
  g.addColorStop(0.55, palette.prussian + "1c");
  g.addColorStop(1, palette.prussian + "00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function UniverseDecor() {
  const store = useUniverse();
  const spheres = useRef<(THREE.Mesh | null)[]>([]);
  const orbit = useRef<THREE.Mesh>(null);
  const shadow = useMemo(() => shadowTexture(), []);

  useFrame(({ clock }) => {
    const t = store.reduced ? 0 : clock.elapsedTime;
    SPHERES.forEach((s, i) => {
      const m = spheres.current[i];
      if (m) m.position.set(s.pos[0] + Math.sin(t * 0.2 * s.s) * 0.2, s.pos[1] + Math.sin(t * 0.6 + i) * 0.12, s.pos[2]);
    });
    if (orbit.current) orbit.current.rotation.z = -0.3 + t * 0.02;
  });

  return (
    <group>
      <mesh ref={orbit} rotation={[1.33, 0.1, -0.3]} position={[0, 0.6, 0]}>
        <torusGeometry args={[4.7, 0.011, 6, 260]} />
        <meshStandardMaterial color={mixHex(palette.coral, palette.sand, 0.35)} roughness={0.4} metalness={0.4} />
      </mesh>
      {SPHERES.map((s, i) => (
        <mesh key={i} ref={(el) => void (spheres.current[i] = el)} position={s.pos as unknown as THREE.Vector3Tuple} castShadow>
          <sphereGeometry args={[s.r, 48, 32]} />
          <meshPhysicalMaterial color={s.color} roughness={0.5} clearcoat={0.3} />
        </mesh>
      ))}
      <mesh position={[0, -1.05, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[10, 10]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
