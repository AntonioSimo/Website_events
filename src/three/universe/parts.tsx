"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import { mixHex, palette } from "@/lib/tokens";
import { useKit } from "./kit";

const RIM_IDLE = new THREE.Color(mixHex(palette.sand, palette.coral, 0.25));
const RIM_FOCUS = new THREE.Color(palette.coral);

type PlatformProps = {
  index: number;
  rx: number;
  rz: number;
  thickness?: number;
  top?: THREE.Material;
  /** Height of the recessed pedestal below the slab (0 = none). */
  pedestal?: number;
};

/**
 * A floating sculptural platform: thick elliptical slab with a recessed
 * underside, a fine rim that turns coral when its sector is focused, and a
 * pedestal column that grounds it to the plinth level below.
 */
export function Platform({ index, rx, rz, thickness = 0.42, top, pedestal = 0 }: PlatformProps) {
  const { mat } = useKit();
  const store = useUniverse();
  const rimMat = useMemo(() => new THREE.MeshBasicMaterial({ color: RIM_IDLE.clone(), toneMapped: false }), []);
  const slabMats = useMemo(() => [mat.plaster, top ?? mat.ivory, mat.plaster], [mat, top]);
  useEffect(() => () => rimMat.dispose(), [rimMat]);

  useFrame((_, dt) => {
    const goal = store.focus === index ? RIM_FOCUS : RIM_IDLE;
    rimMat.color.lerp(goal, store.reduced ? 1 : 1 - Math.exp(-dt * 6));
  });

  return (
    <group>
      <mesh position={[0, -thickness / 2, 0]} scale={[rx, 1, rz]} material={slabMats} castShadow receiveShadow>
        <cylinderGeometry args={[1, 0.97, thickness, 96, 1]} />
      </mesh>
      <mesh position={[0, -thickness * 0.32, 0]} scale={[rx * 1.004, 1, rz * 1.004]} material={rimMat}>
        <cylinderGeometry args={[1, 1, 0.035, 96, 1, true]} />
      </mesh>
      <mesh position={[0, -thickness - 0.09, 0]} scale={[rx * 0.82, 1, rz * 0.82]} material={mat.sand} receiveShadow>
        <cylinderGeometry args={[1, 0.94, 0.18, 72]} />
      </mesh>
      {pedestal > 0 && (
        <mesh position={[0, -thickness - 0.18 - pedestal / 2, -rz * 0.1]} material={mat.plaster} castShadow>
          <cylinderGeometry args={[Math.min(rx, rz) * 0.32, Math.min(rx, rz) * 0.38, pedestal, 48]} />
        </mesh>
      )}
    </group>
  );
}

/** Sculptural tree: slim trunk + clustered faceted canopy in warm sand. */
export function Tree({ position, scale = 1, seed = 1 }: { position: [number, number, number]; scale?: number; seed?: number }) {
  const { mat } = useKit();
  const blobs = useMemo(() => {
    const out: { p: [number, number, number]; r: number }[] = [];
    let s = seed * 9301;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 0.12 + rnd() * 0.2;
      out.push({ p: [Math.cos(a) * d, 0.95 + rnd() * 0.38, Math.sin(a) * d * 0.8], r: 0.15 + rnd() * 0.1 });
    }
    return out;
  }, [seed]);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.11, 0]} material={mat.plaster} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.16, 0.22, 24]} />
      </mesh>
      <mesh position={[0, 0.55, 0]} material={mat.trunk} castShadow>
        <cylinderGeometry args={[0.018, 0.03, 0.75, 6]} />
      </mesh>
      {blobs.map((b, i) => (
        <mesh key={i} position={b.p} material={mat.foliage} castShadow>
          <icosahedronGeometry args={[b.r, 0]} />
        </mesh>
      ))}
    </group>
  );
}

/** Soft blob shadow on the surface below (used where real shadows are off). */
export function Blob({ position, size }: { position: [number, number, number]; size: [number, number] }) {
  const { mat, geo } = useKit();
  return <mesh geometry={geo.plane} material={mat.shadow} position={position} rotation-x={-Math.PI / 2} scale={[size[0], size[1], 1]} renderOrder={-1} userData={{ noFit: true }} />;
}

/** Instanced helper: lay out matrices (and optional colours) once. */
export function useInstances(
  ref: React.RefObject<THREE.InstancedMesh | null>,
  items: { p: [number, number, number]; r?: [number, number, number]; s?: number | [number, number, number]; c?: string }[],
) {
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    items.forEach((it, i) => {
      d.position.set(...it.p);
      d.rotation.set(...(it.r ?? [0, 0, 0]));
      if (Array.isArray(it.s)) d.scale.set(...it.s);
      else d.scale.setScalar(it.s ?? 1);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      if (it.c) m.setColorAt(i, c.set(it.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [ref, items]);
}
