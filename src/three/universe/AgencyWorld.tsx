"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";

import { roundedBox } from "@/three/geometries/roundedBox";
import { useKit } from "./kit";
import { Platform, Tree } from "./parts";

function roundedRectShape(w: number, h: number, r: number, y0 = 0) {
  const s = new THREE.Shape();
  const x0 = -w / 2;
  s.moveTo(x0 + r, y0);
  s.lineTo(x0 + w - r, y0);
  s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  s.lineTo(x0 + w, y0 + h - r);
  s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  s.lineTo(x0 + r, y0 + h);
  s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

const BOOTH = { x: 0.05, z0: -1.0, depth: 1.25, w: 2.3, h: 2.05 };

/** D. AGENCIES & EXPERIENCES — exhibition pavilion, keynote screen, reception, lounge, catering, gallery portal. */
export function AgencyWorld({ index }: { index: number }) {
  const { mat, geo: kitGeo } = useKit();

  const geo = useMemo(() => {
    const outer = roundedRectShape(BOOTH.w, BOOTH.h, 0.42);
    outer.holes.push(roundedRectShape(BOOTH.w - 0.3, BOOTH.h - 0.3, 0.3, 0.14) as unknown as THREE.Path);
    const frame = new THREE.ExtrudeGeometry(outer, { depth: BOOTH.depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 14 });
    return {
      frame,
      counter: roundedBox(1.05, 0.42, 0.34, 0.06),
      seat: roundedBox(0.36, 0.16, 0.34, 0.06),
      back: roundedBox(0.36, 0.26, 0.09, 0.04),
      panel: roundedBox(0.86, 1.3, 0.06, 0.03),
    };
  }, []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const inner = { w: BOOTH.w - 0.3, h: BOOTH.h - 0.3, y: 0.14 };

  return (
    <group>
      <Platform index={index} rx={2.4} rz={1.55} pedestal={0.5} />

      {/* Pavilion: deep prussian portal */}
      <group position={[BOOTH.x, 0, BOOTH.z0]}>
        <mesh geometry={geo.frame} material={mat.prussian} castShadow receiveShadow />
        <mesh position={[0, inner.y + inner.h / 2, 0.03]} material={mat.ivory} receiveShadow>
          <planeGeometry args={[inner.w, inner.h]} />
        </mesh>
        <mesh position={[0, inner.y + 0.005, BOOTH.depth / 2]} rotation-x={-Math.PI / 2} material={mat.sand} receiveShadow>
          <planeGeometry args={[inner.w, BOOTH.depth]} />
        </mesh>
        {/* Keynote screen + side display */}
        <mesh position={[-0.18, 1.12, 0.05]} material={mat.prussianMatte}>
          <boxGeometry args={[1.18, 0.7, 0.03]} />
        </mesh>
        <mesh position={[-0.18, 1.12, 0.068]} material={mat.keynote}>
          <planeGeometry args={[1.1, 0.62]} />
        </mesh>
        <mesh position={[0.68, 1.02, 0.06]} material={mat.dash}>
          <planeGeometry args={[0.42, 0.24]} />
        </mesh>
        {/* Reception desk + host */}
        <group position={[0.1, inner.y, 0.85]}>
          <mesh geometry={geo.counter} position={[0, 0.21, 0]} material={mat.ivory} castShadow receiveShadow />
          <mesh position={[0, 0.3, 0.172]} material={mat.neonCoral}>
            <planeGeometry args={[1.0, 0.022]} />
          </mesh>
          <mesh geometry={kitGeo.figure} position={[0.32, 0.03, -0.32]} scale={0.32} material={mat.crowd} castShadow />
        </group>
      </group>

      {/* Freestanding exhibition panel */}
      <group position={[1.62, 0, 0.18]} rotation-y={-0.42}>
        <mesh geometry={geo.panel} position={[0, 0.72, 0]} material={mat.prussian} castShadow />
        <mesh position={[0, 0.74, 0.032]} material={mat.exhibit}>
          <planeGeometry args={[0.74, 1.1]} />
        </mesh>
      </group>

      {/* Lounge */}
      {[
        [1.05, 1.0, -0.4],
        [1.75, 0.82, -0.75],
      ].map(([x, z, ry], i) => (
        <group key={i} position={[x, 0, z]} rotation-y={ry}>
          <mesh geometry={geo.seat} position={[0, 0.12, 0]} material={mat.ivory} castShadow receiveShadow />
          <mesh geometry={geo.back} position={[0, 0.3, -0.13]} material={mat.ivory} castShadow />
        </group>
      ))}
      <mesh position={[1.38, 0.1, 1.12]} material={mat.marble} castShadow>
        <cylinderGeometry args={[0.13, 0.11, 0.2, 32]} />
      </mesh>

      {/* Catering counter with cloches */}
      <group position={[-1.45, 0, 0.62]} rotation-y={0.35}>
        <mesh position={[0, 0.2, 0]} material={mat.sand} castShadow receiveShadow>
          <boxGeometry args={[0.8, 0.4, 0.3]} />
        </mesh>
        <mesh position={[0, 0.405, 0]} material={mat.marble}>
          <boxGeometry args={[0.84, 0.02, 0.34]} />
        </mesh>
        {[-0.24, 0.02, 0.26].map((x) => (
          <mesh key={x} position={[x, 0.415, 0]} material={mat.brass} castShadow>
            <sphereGeometry args={[0.09, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        ))}
      </group>

      {/* Gallery portal + trees */}
      <group position={[2.05, 0, -0.75]} rotation-y={-0.5}>
        {[-0.42, 0.42].map((x) => (
          <mesh key={x} position={[x, 1.05, 0]} material={mat.ivory} castShadow receiveShadow>
            <boxGeometry args={[0.22, 2.1, 0.22]} />
          </mesh>
        ))}
        <mesh position={[0, 2.18, 0]} material={mat.ivory} castShadow>
          <boxGeometry args={[1.12, 0.16, 0.26]} />
        </mesh>
      </group>
      <Tree position={[-1.75, 0, -0.55]} scale={1.05} seed={5} />
      <Tree position={[2.05, 0, 0.3]} scale={0.95} seed={8} />
    </group>
  );
}
