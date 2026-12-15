"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useControl } from "@/animations/control/controlStore";
import { easeOutBack, easeOutCubic } from "@/animations/core/math";
import { roundedBox } from "@/three/geometries/roundedBox";
import { useControlKit } from "./kit";

/** Arch outline (legs + semicircular crown) with a matching inner opening. */
function archGeometry(w: number, h: number, t: number, depth: number) {
  const outer = new THREE.Shape();
  const r = w / 2;
  outer.moveTo(-r, 0);
  outer.lineTo(-r, h - r);
  outer.absarc(0, h - r, r, Math.PI, 0, true);
  outer.lineTo(r, 0);
  outer.lineTo(r - t, 0);
  outer.lineTo(r - t, h - r);
  outer.absarc(0, h - r, r - t, 0, Math.PI, false);
  outer.lineTo(-r + t, 0);
  outer.closePath();
  const g = new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 48 });
  g.translate(0, 0, -depth / 2);
  return g;
}

/**
 * RIGHT WORLD — CONTROL. A tiered ivory plinth with prussian bands, coral and
 * prussian arches, aligned fins, and the unified platform: one panel where
 * calendar and bookings sit in order, a confirmation badge and rising bars.
 * It brightens and locks into place as the shards arrive.
 */
export function ControlWorld() {
  const store = useControl();
  const { mat } = useControlKit();
  const panel = useRef<THREE.Group>(null);
  const badge = useRef<THREE.Group>(null);
  const bars = useRef<(THREE.Mesh | null)[]>([]);
  const sphere = useRef<THREE.Mesh>(null);

  const geo = useMemo(() => {
    const check = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([new THREE.Vector3(-0.16, 0.0, 0), new THREE.Vector3(-0.05, -0.11, 0), new THREE.Vector3(0.18, 0.14, 0)], false, "catmullrom", 0),
      24,
      0.035,
      8,
      false,
    );
    return {
      coralArch: archGeometry(3.0, 4.5, 0.55, 0.7),
      prussianArch: archGeometry(2.7, 3.7, 0.4, 0.5),
      panel: roundedBox(2.5, 1.7, 0.1, 0.06),
      check,
    };
  }, []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const BARS = [0.45, 0.7, 0.55, 0.95, 1.2];

  useFrame(({ clock }) => {
    const t = store.reduced ? 0 : clock.elapsedTime;
    const env = store.env;
    const lock = store.lock;
    if (panel.current) {
      const e = easeOutCubic(Math.min(1, Math.max(0, (env - 0.2) / 0.8)));
      panel.current.position.set(1.85, 2.85 + (1 - e) * 0.6 + Math.sin(t * 0.6) * 0.04, -0.7);
      panel.current.scale.setScalar(0.001 + e * 0.999);
    }
    if (badge.current) {
      const e = lock <= 0 ? 0 : easeOutBack(Math.min(1, lock), 2.2);
      badge.current.scale.setScalar(0.001 + Math.max(0, e));
      badge.current.rotation.y = (1 - Math.min(1, lock)) * 1.6;
    }
    bars.current.forEach((b, i) => {
      if (!b) return;
      const e = easeOutCubic(Math.min(1, Math.max(0, lock * 1.4 - i * 0.08)));
      const h = BARS[i] * (0.15 + 0.85 * e);
      b.scale.y = h;
      b.position.y = h / 2;
    });
    if (sphere.current) sphere.current.position.y = 3.7 + Math.sin(t * 0.5) * 0.12;
  });

  return (
    <group>
      {/* Tiered plinth */}
      <mesh position={[0.3, -0.17, 0]} scale={[4.0, 1, 1.25]} material={[mat.plaster, mat.ivory, mat.plaster]} castShadow receiveShadow>
        <cylinderGeometry args={[1, 0.99, 0.34, 96]} />
      </mesh>
      <mesh position={[0.35, -0.42, 0.02]} scale={[4.12, 1, 1.32]} material={mat.prussian} receiveShadow>
        <cylinderGeometry args={[1, 1, 0.16, 96]} />
      </mesh>
      <mesh position={[0.45, -0.66, 0.06]} scale={[4.45, 1, 1.5]} material={[mat.plaster, mat.ivory, mat.plaster]} receiveShadow>
        <cylinderGeometry args={[1, 0.98, 0.32, 96]} />
      </mesh>
      {/* Coral steps */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[3.75 + i * 0.32, -0.32 - i * 0.16, 1.05 - i * 0.05]} material={i % 2 ? mat.sand : mat.coral} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.16, 0.7]} />
        </mesh>
      ))}

      {/* Architecture */}
      <mesh geometry={geo.coralArch} position={[2.75, -0.5, -2.4]} material={mat.coral} castShadow receiveShadow />
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[2.12 + i * 0.21, 1.2, -2.55]} material={mat.ivory} receiveShadow>
          <boxGeometry args={[0.07, 3.4, 0.12]} />
        </mesh>
      ))}
      <mesh geometry={geo.prussianArch} position={[1.15, -0.34, -1.5]} material={mat.prussian} castShadow receiveShadow />
      <mesh position={[-1.9, 0.6, -1.9]} material={mat.ivory} castShadow receiveShadow>
        <boxGeometry args={[1.3, 1.9, 1.0]} />
      </mesh>
      <mesh position={[-1.0, 0.25, -1.4]} material={mat.sand} castShadow receiveShadow>
        <boxGeometry args={[0.9, 1.0, 0.8]} />
      </mesh>
      <mesh position={[4.6, 0.85, -1.3]} material={mat.plaster} castShadow receiveShadow>
        <boxGeometry args={[0.9, 2.6, 0.9]} />
      </mesh>

      {/* The unified platform panel */}
      <group ref={panel} rotation-y={-0.22}>
        <mesh geometry={geo.panel} material={mat.prussian} castShadow />
        <mesh position={[0, 0, 0.052]} material={mat.panel}>
          <planeGeometry args={[2.4, 1.6]} />
        </mesh>
      </group>
      {/* Confirmation badge */}
      <group ref={badge} position={[3.25, 2.2, 0.05]}>
        <mesh rotation-x={Math.PI / 2} material={mat.coral} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.12, 48]} />
        </mesh>
        <mesh geometry={geo.check} position={[0, 0, 0.07]} material={mat.ivory} />
      </group>
      {/* Rising bars */}
      <group position={[4.1, 0, -0.3]}>
        {BARS.map((_, i) => (
          <mesh key={i} ref={(el) => void (bars.current[i] = el)} position={[i * 0.19, 0, 0]} material={i === 4 ? mat.coral : mat.prussian} castShadow>
            <boxGeometry args={[0.13, 1, 0.13]} />
          </mesh>
        ))}
      </group>

      {/* Sculptural tree + spheres */}
      <group position={[5.15, -0.5, 0.35]}>
        <mesh position={[0, 0.16, 0]} material={mat.plaster} castShadow receiveShadow>
          <cylinderGeometry args={[0.32, 0.26, 0.32, 32]} />
        </mesh>
        <mesh position={[0, 0.8, 0]} material={mat.trunk} castShadow>
          <cylinderGeometry args={[0.025, 0.045, 1.1, 6]} />
        </mesh>
        {(
          [
            [0, 1.45, 0, 0.36],
            [-0.28, 1.25, 0.1, 0.28],
            [0.3, 1.3, -0.05, 0.3],
            [0.05, 1.75, 0.05, 0.26],
            [-0.15, 1.6, -0.2, 0.24],
          ] as const
        ).map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} material={mat.foliage} castShadow>
            <icosahedronGeometry args={[r, 0]} />
          </mesh>
        ))}
      </group>
      <mesh ref={sphere} position={[0.6, 4.35, -1.3]} material={mat.ivory} castShadow>
        <sphereGeometry args={[0.42, 48, 32]} />
      </mesh>
      <mesh position={[4.0, -0.02, 1.25]} material={mat.coral} castShadow>
        <sphereGeometry args={[0.26, 32, 24]} />
      </mesh>
    </group>
  );
}
