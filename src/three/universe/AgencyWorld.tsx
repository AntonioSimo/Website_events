"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { useUniverse } from "@/animations/universe/universeStore";
import { mixHex, palette } from "@/lib/tokens";

function frameGeometry(w: number, h: number, d: number, t: number) {
  const parts: THREE.BufferGeometry[] = [];
  const add = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    g.translate(x, y, z);
    parts.push(g);
  };
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) add(t, h, t, x, h / 2, z);
  for (const y of [h]) {
    for (const z of [-d / 2, d / 2]) add(w + t, t, t, 0, y, z);
    for (const x of [-w / 2, w / 2]) add(t, t, d + t, x, y, 0);
  }
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}

/** D. AGENCIES & EXPERIENCES — modular pavilion, keynote screen, lectern, exhibition panels, catering, suspended installation. */
export function AgencyWorld({ screen, lite }: { screen: THREE.Texture; lite: boolean }) {
  const store = useUniverse();
  const cubes = useRef<THREE.InstancedMesh>(null);
  const frame = useMemo(() => frameGeometry(1.15, 1.05, 0.9, 0.045), []);
  const grid = lite ? 3 : 4;
  const count = grid * grid * 2;
  const d = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) cubes.current?.setColorAt(i, c.set(i % 5 === 0 ? palette.coral : i % 3 === 0 ? palette.prussian : palette.ivory));
    if (cubes.current?.instanceColor) cubes.current.instanceColor.needsUpdate = true;
  }, [count]);

  useFrame(({ clock }) => {
    const t = store.reduced ? 0 : clock.elapsedTime;
    const m = cubes.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const gx = i % grid;
      const gz = Math.floor(i / grid) % grid;
      const layer = Math.floor(i / (grid * grid));
      const s = (grid - 1) / 2;
      d.position.set((gx - s) * 0.19, 1.55 + layer * 0.2 + Math.sin(t * 0.9 + gx * 0.8 + gz * 0.6) * 0.05, (gz - s) * 0.19);
      d.rotation.set(t * 0.3 + i, t * 0.4 + i * 0.5, 0);
      d.scale.setScalar(0.085);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Pavilion */}
      <group position={[-0.32, 0, -0.3]}>
        <mesh geometry={frame} castShadow>
          <meshStandardMaterial color={palette.prussian} roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.002, 0]} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[1.15, 0.9]} />
          <meshStandardMaterial color={palette.sand} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.58, -0.43]} castShadow>
          <boxGeometry args={[0.9, 0.52, 0.03]} />
          <meshStandardMaterial color={palette.prussian} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.58, -0.413]}>
          <planeGeometry args={[0.84, 0.46]} />
          <meshStandardMaterial map={screen} roughness={0.6} />
        </mesh>
        {/* Lectern */}
        <mesh position={[0.28, 0.2, 0.12]} castShadow>
          <boxGeometry args={[0.2, 0.4, 0.16]} />
          <meshPhysicalMaterial color={palette.ivory} roughness={0.4} clearcoat={0.4} />
        </mesh>
        <mesh position={[0.28, 0.25, 0.201]}>
          <planeGeometry args={[0.2, 0.025]} />
          <meshBasicMaterial color={palette.coral} toneMapped={false} />
        </mesh>
      </group>
      {/* Exhibition panels */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0.62 + i * 0.2, 0, -0.15 + i * 0.32]} rotation-y={-0.5 - i * 0.12}>
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[0.34, 0.84, 0.035]} />
            <meshPhysicalMaterial color={i === 1 ? palette.sand : palette.ivory} roughness={0.55} clearcoat={0.2} />
          </mesh>
          <mesh position={[0, 0.7, 0.019]}>
            <planeGeometry args={[0.26, 0.05]} />
            <meshBasicMaterial color={i === 1 ? palette.prussian : palette.coral} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Catering counter with cloches */}
      <group position={[-0.15, 0, 0.62]}>
        <mesh position={[0, 0.17, 0]} castShadow>
          <boxGeometry args={[0.95, 0.34, 0.3]} />
          <meshStandardMaterial color={mixHex(palette.sand, palette.ivory, 0.3)} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.34, 0.152]}>
          <planeGeometry args={[0.95, 0.03]} />
          <meshBasicMaterial color={palette.coral} toneMapped={false} />
        </mesh>
        {[-0.3, 0, 0.3].map((x) => (
          <group key={x} position={[x, 0.345, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.11, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={palette.sand} roughness={0.18} metalness={0.85} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <sphereGeometry args={[0.018, 10, 8]} />
              <meshStandardMaterial color={palette.prussian} roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Suspended installation */}
      <instancedMesh ref={cubes} args={[undefined, undefined, count]} position={[-0.3, 0, -0.3]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.45} metalness={0.15} />
      </instancedMesh>
    </group>
  );
}
