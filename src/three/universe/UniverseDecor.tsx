"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import { flutedColumn, merge, sweepBand } from "@/three/geometries/sculpt";
import { useKit } from "./kit";
import type { UniverseLayout } from "./layout";
import { Blob } from "./parts";

const COLUMNS: [number, number, number, number][] = [
  // x, z, radius, height
  [-0.42, -0.35, 0.16, 0.62],
  [-0.12, -0.5, 0.17, 0.82],
  [0.2, -0.42, 0.15, 0.72],
  [0.46, -0.25, 0.14, 0.52],
  [-0.2, -0.12, 0.13, 0.45],
  [0.12, -0.15, 0.12, 0.38],
];

/**
 * The sculpture that binds the four worlds into one installation:
 * marble plinth with a cluster of fluted columns, a prussian ribbon sweeping
 * through the foreground, ivory discs, interlocked rings and floating spheres.
 */
export function UniverseDecor({ layout }: { layout: UniverseLayout }) {
  const { mat } = useKit();
  const store = useUniverse();
  const spheres = useRef<(THREE.Mesh | null)[]>([]);
  const rings = useRef<THREE.Group>(null);
  const d = layout.decor;

  const geo = useMemo(() => {
    const ribbonCurve = new THREE.CatmullRomCurve3(d.ribbon.map((p) => new THREE.Vector3(...p)));
    const up = new THREE.Vector3(0, 1, 0);
    return {
      ribbon: sweepBand(ribbonCurve, {
        width: (u) => 0.62 + Math.sin(u * Math.PI) * 0.18,
        thickness: 0.11,
        across: (u, t) => up.clone().applyAxisAngle(t, -0.32 + u * 0.18),
        segments: 110,
      }),
      columns: merge(
        COLUMNS.map(([x, z, r, h]) => {
          const g = flutedColumn(r, h, 14, 0.07);
          g.translate(x, 0, z);
          return g;
        }),
      ),
    };
  }, [d.ribbon]);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const tone = { coral: mat.coral, prussian: mat.prussian, ivory: mat.ivory } as const;

  useFrame(({ clock }) => {
    const t = store.reduced ? 0 : clock.elapsedTime;
    d.spheres.forEach((s, i) => {
      const m = spheres.current[i];
      if (m) m.position.set(s.pos[0] + Math.sin(t * 0.21 + i) * 0.08 * s.float, s.pos[1] + Math.sin(t * 0.55 + i * 1.7) * 0.14 * s.float, s.pos[2]);
    });
    if (rings.current) {
      rings.current.rotation.y = -0.5 + Math.sin(t * 0.12) * 0.25;
      rings.current.children[1].rotation.z = t * 0.15;
    }
  });

  return (
    <group>
      {/* Marble plinth + fluted column cluster */}
      <group position={d.plinth}>
        <mesh position={[0, -0.06, 0]} material={mat.sand} receiveShadow>
          <cylinderGeometry args={[1.82, 1.86, 0.12, 96]} />
        </mesh>
        <mesh position={[0, 0.27, 0]} material={mat.marble} castShadow receiveShadow>
          <cylinderGeometry args={[1.58, 1.6, 0.54, 96]} />
        </mesh>
        <mesh geometry={geo.columns} position={[0, 0.54, 0]} material={mat.ivory} castShadow receiveShadow />
      </group>

      {/* Prussian ribbon */}
      <mesh geometry={geo.ribbon} material={mat.prussian} castShadow receiveShadow />

      {/* Ivory ground discs */}
      {d.discs.map((disc, i) => (
        <mesh key={i} position={disc.pos} scale={[disc.r[0], 1, disc.r[1]]} material={mat.ivory} receiveShadow>
          <cylinderGeometry args={[1, 0.98, 0.16, 96]} />
        </mesh>
      ))}

      {/* Interlocked rings */}
      <group ref={rings} position={d.rings} userData={{ noFit: true }}>
        <mesh rotation={[0.2, 0, 0.15]} material={mat.ivory} castShadow>
          <torusGeometry args={[1.15, 0.26, 32, 128]} />
        </mesh>
        <mesh position={[0.75, -0.5, 0.4]} rotation={[1.2, 0.3, 0]} material={mat.plaster} castShadow>
          <torusGeometry args={[0.7, 0.14, 24, 96]} />
        </mesh>
      </group>

      {/* Suspended spheres */}
      {d.spheres.map((s, i) => (
        <mesh key={i} ref={(el) => void (spheres.current[i] = el)} position={s.pos} material={tone[s.tone]} userData={{ noFit: s.float > 0 }} castShadow>
          <sphereGeometry args={[s.r, 48, 32]} />
        </mesh>
      ))}

      <Blob position={d.shadow.pos} size={d.shadow.size} />
    </group>
  );
}
