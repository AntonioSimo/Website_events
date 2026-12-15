"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useControl } from "@/animations/control/controlStore";
import { roundedBox } from "@/three/geometries/roundedBox";
import { useControlKit } from "./kit";

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const SMOKE: { p: [number, number, number]; s: number; m: number; spin: number }[] = [
  { p: [-4.6, 2.6, -2.6], s: 4.2, m: 0, spin: 0.02 },
  { p: [-2.4, 2.9, -2.8], s: 3.4, m: 1, spin: -0.025 },
  { p: [-5.2, 1.0, -2.2], s: 4.0, m: 2, spin: 0.03 },
  { p: [-3.0, 1.7, -1.9], s: 3.4, m: 0, spin: -0.02 },
  { p: [-0.5, 2.3, -2.4], s: 2.8, m: 1, spin: 0.035 },
  { p: [-6.2, 3.0, -2.0], s: 3.0, m: 2, spin: -0.03 },
  { p: [-1.4, 0.8, -1.6], s: 2.8, m: 0, spin: 0.04 },
  { p: [1.0, 1.0, -2.2], s: 2.2, m: 2, spin: -0.03 },
  { p: [-4.2, -0.1, -0.8], s: 2.6, m: 1, spin: 0.03 },
];

type Floater = { base: [number, number, number]; rot: [number, number, number]; spin: [number, number, number]; bob: number };

/** calendar · ticket · ticket · clock · laptop */
const FLOATERS: Floater[] = [
  { base: [-3.0, 2.75, -0.5], rot: [0.25, 0.5, -0.3], spin: [0.12, 0.18, 0.05], bob: 0 },
  { base: [-0.9, 2.65, 0.2], rot: [0.2, -0.4, 1.2], spin: [0.25, 0.1, 0.2], bob: 1 },
  { base: [-4.6, 0.3, 1.2], rot: [0.4, 0.6, 0.5], spin: [0.15, 0.22, 0.1], bob: 2 },
  { base: [-4.1, 1.75, 0.2], rot: [0.1, 0.55, 0.15], spin: [0.03, 0.08, 0.06], bob: 3 },
  { base: [-5.6, 3.3, -1.0], rot: [0.5, 0.6, -0.35], spin: [0.1, 0.12, 0.08], bob: 4 },
];

/**
 * LEFT WORLD — CHAOS. Dark billowing smoke, broken prussian steps and the
 * debris of disconnected tools (calendar, tickets, clock, laptop), all
 * drifting and tumbling. It calms down as the platform takes over (env).
 */
export function ChaosWorld() {
  const store = useControl();
  const { mat, lite } = useControlKit();
  const smoke = useRef<(THREE.Mesh | null)[]>([]);
  const shards = useRef<THREE.InstancedMesh>(null);
  const phase = useRef(0);

  const geo = useMemo(
    () => ({
      calendar: roundedBox(1.25, 1.05, 0.07, 0.04),
      ticket: roundedBox(0.95, 0.4, 0.02, 0.02),
      laptopBase: roundedBox(1.1, 0.05, 0.75, 0.02),
      laptopLid: roundedBox(1.1, 0.72, 0.04, 0.02),
      shard: new THREE.TetrahedronGeometry(1, 0),
      plane: new THREE.PlaneGeometry(1, 1),
    }),
    [],
  );
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const floats = useRef<(THREE.Group | null)[]>([]);

  const shardItems = useMemo(() => {
    const r = rng(17);
    const n = lite ? 34 : 70;
    return Array.from({ length: n }, () => ({
      p: [-6.2 + r() * 8.2, -0.3 + r() * 3.9, -1.8 + r() * 3.0] as [number, number, number],
      s: [0.06 + r() * 0.24, 0.05 + r() * 0.2, 0.03 + r() * 0.12] as [number, number, number],
      r: [r() * 6, r() * 6, r() * 6] as [number, number, number],
      v: 0.2 + r() * 0.8,
    }));
  }, [lite]);

  const d = useMemo(() => new THREE.Object3D(), []);
  const pose = (t: number) => {
    const m = shards.current;
    if (!m) return;
    shardItems.forEach((it, i) => {
      d.position.set(it.p[0] + Math.sin(t * 0.3 + i) * 0.12, it.p[1] + Math.sin(t * 0.5 + i * 1.3) * 0.15, it.p[2]);
      d.rotation.set(it.r[0] + t * it.v, it.r[1] + t * it.v * 0.7, it.r[2]);
      d.scale.set(...it.s);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  useEffect(() => {
    pose(0);
    shards.current?.computeBoundingSphere();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pose only reads refs and memoised items
  }, [shardItems]);

  useFrame((_, dt) => {
    // The storm slows as control takes over (never fully still; frozen for reduced motion).
    phase.current += store.reduced ? 0 : dt * (1 - store.env * 0.7);
    const t = phase.current;
    FLOATERS.forEach((f, i) => {
      const g = floats.current[i];
      if (!g) return;
      g.position.set(f.base[0] + Math.sin(t * 0.4 + f.bob) * 0.1, f.base[1] + Math.sin(t * 0.7 + f.bob * 1.7) * 0.14, f.base[2]);
      g.rotation.set(f.rot[0] + Math.sin(t * f.spin[0] * 3) * 0.3, f.rot[1] + t * f.spin[1], f.rot[2] + Math.sin(t * f.spin[2] * 4) * 0.25);
    });
    smoke.current.forEach((m, i) => {
      if (!m) return;
      m.rotation.z = t * SMOKE[i].spin;
      m.position.x = SMOKE[i].p[0] + Math.sin(t * 0.15 + i) * 0.25;
    });
    mat.smoke.forEach((m, i) => (m.opacity = (0.95 - i * 0.08) * (1 - store.env * 0.3)));
    if (!lite) pose(t);
  });

  return (
    <group>
      {/* Smoke */}
      {SMOKE.map((s, i) => (
        <mesh key={i} ref={(el) => void (smoke.current[i] = el)} geometry={geo.plane} material={mat.smoke[s.m]} position={s.p} scale={s.s} renderOrder={-2} />
      ))}

      {/* Broken steps */}
      <mesh position={[-0.6, -0.28, 0.1]} material={mat.abyss} castShadow receiveShadow>
        <boxGeometry args={[6.4, 0.56, 2.2]} />
      </mesh>
      <mesh position={[-3.4, -0.72, 1.0]} rotation-z={0.04} material={mat.slate} receiveShadow>
        <boxGeometry args={[3.6, 0.5, 2.6]} />
      </mesh>
      <mesh position={[-5.1, 0.25, 0.3]} rotation={[0, 0.1, -0.16]} material={mat.abyss} castShadow receiveShadow>
        <boxGeometry args={[1.4, 1.5, 1.6]} />
      </mesh>
      <mesh position={[1.6, -0.58, 1.1]} rotation={[0.05, -0.2, 0.1]} material={mat.slate} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.36, 1.2]} />
      </mesh>
      <mesh position={[-1.8, -0.95, 1.85]} rotation-y={0.06} material={mat.deep} receiveShadow>
        <boxGeometry args={[7.2, 0.3, 1.2]} />
      </mesh>
      <mesh position={[-4.6, 1.2, -0.8]} rotation={[0.1, 0.3, 0.5]} material={mat.slate} castShadow>
        <boxGeometry args={[0.7, 2.6, 0.5]} />
      </mesh>

      {/* Calendar */}
      <group ref={(el) => void (floats.current[0] = el)}>
        <mesh geometry={geo.calendar} material={mat.abyss} castShadow />
        <mesh position={[0, 0, 0.037]} material={mat.calendar}>
          <planeGeometry args={[1.17, 0.97]} />
        </mesh>
        {[-0.4, -0.13, 0.13, 0.4].map((x) => (
          <mesh key={x} position={[x, 0.53, 0]} rotation-y={Math.PI / 2} material={mat.steel}>
            <torusGeometry args={[0.06, 0.012, 6, 16]} />
          </mesh>
        ))}
      </group>
      {/* Tickets */}
      {[1, 2].map((k) => (
        <group key={k} ref={(el) => void (floats.current[k] = el)}>
          <mesh geometry={geo.ticket} material={mat.ticket} castShadow />
          <mesh position={[0, 0, 0.011]} material={mat.ticket}>
            <planeGeometry args={[0.93, 0.38]} />
          </mesh>
        </group>
      ))}
      {/* Clock */}
      <group ref={(el) => void (floats.current[3] = el)}>
        <mesh rotation-x={Math.PI / 2} material={mat.slate} castShadow>
          <cylinderGeometry args={[0.62, 0.62, 0.12, 48]} />
        </mesh>
        <mesh position={[0, 0, 0.061]} material={mat.clock}>
          <circleGeometry args={[0.55, 48]} />
        </mesh>
      </group>
      {/* Laptop */}
      <group ref={(el) => void (floats.current[4] = el)}>
        <mesh geometry={geo.laptopBase} material={mat.steel} castShadow />
        <group position={[0, 0.02, -0.37]} rotation-x={-1.85}>
          <mesh geometry={geo.laptopLid} position={[0, 0.36, 0]} material={mat.steel} castShadow />
          <mesh position={[0, 0.36, 0.021]} material={mat.screen}>
            <planeGeometry args={[1.0, 0.62]} />
          </mesh>
        </group>
      </group>

      {/* Debris shards + coral accents */}
      <instancedMesh ref={shards} args={[geo.shard, mat.shard, shardItems.length]} castShadow />
      {(
        [
          [-5.3, 2.6, 0.4, 0.26],
          [-4.9, -0.1, 1.9, 0.18],
          [-1.6, 3.2, -0.4, 0.12],
          [1.2, 2.5, -0.6, 0.09],
        ] as const
      ).map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} material={mat.coral} castShadow>
          <sphereGeometry args={[r, 32, 24]} />
        </mesh>
      ))}
    </group>
  );
}
