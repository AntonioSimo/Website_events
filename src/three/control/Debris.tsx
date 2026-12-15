"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useControl } from "@/animations/control/controlStore";
import { mixHex, palette } from "@/lib/tokens";
import type { ControlLayout } from "./layout";

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const RAMP = [mixHex(palette.prussian, "#000000", 0.1), palette.prussian, palette.coral, mixHex(palette.coral, palette.sand, 0.5), palette.ivory].map((c) => new THREE.Color(c));

/**
 * The vortex stream: fine debris spiralling from CHAOS through the vortex
 * into CONTROL while the transformation runs — prussian → coral → ivory
 * along the way. Instanced; one draw call.
 */
export function Debris({ layout, count, still }: { layout: ControlLayout; count: number; still: number }) {
  const store = useControl();
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.OctahedronGeometry(1, 0), []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.6, flatShading: true }), []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );

  const parts = useMemo(() => {
    const r = rng(29);
    return Array.from({ length: count }, () => ({ u: r(), speed: 0.12 + r() * 0.16, rad: 0.2 + r() * 1.0, ang: r() * 6.28, size: 0.025 + r() * r() * 0.11, spin: r() * 6 }));
  }, [count]);

  const tmp = useMemo(() => ({ d: new THREE.Object3D(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), p: new THREE.Vector3(), col: new THREE.Color() }), []);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = store.reduced ? 0 : clock.elapsedTime;
    const live = store.reduced ? still : Math.min(1, store.flight * 4) * (1 - Math.min(1, Math.max(0, (store.assemble - 0.6) / 0.4)));
    m.visible = live > 0.01;
    if (!m.visible) return;
    const { d, a, b, c, p, col } = tmp;
    a.set(layout.chaos[0] + layout.lift[0] * 0.8, layout.chaos[1] + layout.capHeight * 0.55, layout.chaos[2] + 0.4);
    b.set(...layout.mid);
    c.set(layout.control[0] - layout.lift[0] * 1.2, layout.control[1] + layout.capHeight * 0.6, layout.control[2] + 0.4);
    parts.forEach((q, i) => {
      const k = (q.u + t * q.speed) % 1;
      const s = 1 - k;
      p.copy(a).multiplyScalar(s * s).addScaledVector(b, 2 * s * k).addScaledVector(c, k * k);
      const sw = q.ang + t * 1.3 + k * 6;
      const env = Math.sin(Math.PI * k);
      p.x += Math.cos(sw) * q.rad * env * 0.5;
      p.y += Math.sin(sw) * q.rad * env * 0.7;
      p.z += Math.sin(sw * 0.7) * q.rad * env * 0.6;
      d.position.copy(p);
      d.rotation.set(q.spin + t * 2, q.spin * 0.5 + t * 1.4, 0);
      d.scale.setScalar(q.size * env * live + 1e-4);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      const f = k * (RAMP.length - 1);
      const j = Math.min(RAMP.length - 2, Math.floor(f));
      m.setColorAt(i, col.copy(RAMP[j]).lerp(RAMP[j + 1], f - j));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geo, mat, count]} frustumCulled={false} />;
}
