"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import { palette } from "@/lib/tokens";
import { createBeamMaterial, createStageScreenMaterial } from "@/three/materials/universeMaterials";
import { trussGeometry } from "@/three/geometries/sculpt";
import { useKit } from "./kit";
import { Platform } from "./parts";

const STAGE_Z = -0.8;
const ARCH = { w: 1.72, h: 2.0 };
const HEADS = 7;

type Fan = { x: number; z: number; up: boolean; p: number; s: number };

/** B. CONCERTS & FESTIVALS — arched truss stage, haze screen, moving beams, line arrays, crowd. */
export function ConcertWorld({ index }: { index: number }) {
  const { mat, geo: kitGeo, lite } = useKit();
  const store = useUniverse();
  const screen = useMemo(() => createStageScreenMaterial(), []);
  const beams = useMemo(() => [createBeamMaterial(palette.coral, 0.34), createBeamMaterial(palette.ivory, 0.3)], []);
  useEffect(() => () => [screen, ...beams].forEach((m) => m.dispose()), [screen, beams]);
  const heads = useRef<(THREE.Group | null)[]>([]);
  const fansDown = useRef<THREE.InstancedMesh>(null);
  const fansUp = useRef<THREE.InstancedMesh>(null);

  const arch = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      Array.from({ length: 25 }, (_, i) => {
        const a = Math.PI - (i / 24) * Math.PI;
        return new THREE.Vector3(Math.cos(a) * ARCH.w, Math.sin(a) * ARCH.h, 0);
      }),
    );
    const headPts = Array.from({ length: HEADS }, (_, i) => curve.getPointAt(0.2 + (i / (HEADS - 1)) * 0.6));
    return { geo: trussGeometry(curve, 0.075, lite ? 28 : 40, 0.012, 0.006), headPts };
  }, [lite]);

  const crowd = useMemo(() => {
    const n = lite ? 42 : 78;
    const out: Fan[] = [];
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    while (out.length < n) {
      const x = (r() * 2 - 1) * 1.85;
      const z = -0.15 + r() * 1.75;
      if ((x / 1.95) ** 2 + (z / 1.9) ** 2 > 0.92) continue;
      out.push({ x, z, up: r() < 0.38, p: r() * 6.28, s: 0.3 + r() * 0.06 });
    }
    return { down: out.filter((f) => !f.up), up: out.filter((f) => f.up) };
  }, [lite]);

  const d = useMemo(() => new THREE.Object3D(), []);
  const place = (m: THREE.InstancedMesh | null, list: Fan[], t: number, amp: number) => {
    if (!m) return;
    list.forEach((f, i) => {
      d.position.set(f.x, Math.max(0, Math.sin(t * 3.4 + f.p)) * amp, f.z);
      d.rotation.set(0, Math.sin(f.p) * 0.4, 0);
      d.scale.setScalar(f.s);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  useEffect(() => {
    place(fansDown.current, crowd.down, 0, 0);
    place(fansUp.current, crowd.up, 0, 0);
    fansDown.current?.computeBoundingSphere();
    fansUp.current?.computeBoundingSphere();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crowd]);

  useFrame(({ clock }) => {
    const t = store.reduced ? 0 : clock.elapsedTime;
    screen.uniforms.uTime.value = t;
    heads.current.forEach((h, i) => {
      if (h) h.rotation.set(-0.45 + Math.sin(t * 0.55 + i * 0.9) * 0.22, 0, Math.sin(t * 0.7 + i * 1.7) * 0.42);
    });
    if (!lite && !store.reduced) {
      place(fansDown.current, crowd.down, t, 0.02);
      place(fansUp.current, crowd.up, t, 0.035);
    }
  });

  return (
    <group>
      <Platform index={index} rx={2.05} rz={1.95} pedestal={0.5} />
      {/* Stage deck + coral edge */}
      <mesh position={[0, 0.15, STAGE_Z]} material={mat.prussianMatte} castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.3, 1.0]} />
      </mesh>
      <mesh position={[0, 0.29, STAGE_Z + 0.505]} material={mat.neonCoral}>
        <boxGeometry args={[3.1, 0.018, 0.01]} />
      </mesh>
      {/* Haze screen */}
      <mesh position={[0, 1.0, STAGE_Z - 0.42]} material={screen}>
        <planeGeometry args={[3.0, 1.4]} />
      </mesh>
      <mesh position={[0, 1.0, STAGE_Z - 0.47]} material={mat.prussianMatte} castShadow>
        <boxGeometry args={[3.12, 1.52, 0.08]} />
      </mesh>
      {/* Arched truss */}
      <group position={[0, 0.3, STAGE_Z + 0.1]}>
        <mesh geometry={arch.geo} material={mat.steel} castShadow />
        {arch.headPts.map((p, i) => (
          <group key={i} position={p} ref={(el) => void (heads.current[i] = el)}>
            <mesh material={mat.prussianMatte}>
              <cylinderGeometry args={[0.05, 0.06, 0.09, 12]} />
            </mesh>
            <mesh position={[0, -0.05, 0]} material={i % 2 ? mat.neonSoft : mat.flame}>
              <circleGeometry args={[0.04, 12]} />
            </mesh>
            {!lite && (
              <mesh position={[0, -1.05, 0]} material={beams[i % 2]} renderOrder={3}>
                <coneGeometry args={[0.32, 2.1, 24, 1, true]} />
              </mesh>
            )}
          </group>
        ))}
      </group>
      {/* Line arrays (flown) + subs */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.98, 0, STAGE_Z + 0.15]}>
          <mesh position={[0, 2.08, 0]} material={mat.steel}>
            <boxGeometry args={[0.36, 0.03, 0.3]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} position={[0, 1.95 - k * 0.15, k * 0.012]} rotation-x={k * 0.06} material={mat.prussianMatte} castShadow>
              <boxGeometry args={[0.34, 0.13, 0.28]} />
            </mesh>
          ))}
          <mesh position={[0, 0.2, 0.2]} material={mat.prussianMatte} castShadow>
            <boxGeometry args={[0.36, 0.4, 0.34]} />
          </mesh>
        </group>
      ))}
      {/* Crowd silhouettes */}
      <instancedMesh ref={fansDown} args={[kitGeo.figure, mat.crowd, crowd.down.length]} castShadow />
      <instancedMesh ref={fansUp} args={[kitGeo.figureUp, mat.crowd, crowd.up.length]} castShadow />
      {/* Barrier */}
      <mesh position={[0, 0.12, -0.22]} material={mat.steel}>
        <boxGeometry args={[2.9, 0.025, 0.025]} />
      </mesh>
    </group>
  );
}
