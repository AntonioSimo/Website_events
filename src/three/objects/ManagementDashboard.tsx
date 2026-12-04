"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { easeInOutCubic, easeOutBack, lerp, segment } from "@/animations/core/math";
import { useHeroProgress } from "@/animations/hero/heroProgress";
import { mixHex, palette } from "@/lib/tokens";
import { roundedBox } from "@/three/geometries/roundedBox";
import type { HeroTextureSet } from "@/three/textures/proceduralTextures";

const BARS = [0.34, 0.52, 0.41, 0.72, 0.6, 0.88, 0.7];
const FRAME = { w: 4.7, h: 3.3 };

/**
 * STAGE 07 — ONE INTEGRATED SYSTEM: an abstract management dashboard.
 * The booking calendar (BookingCalendar) docks into its left panel; the
 * ticket from stage 02 returns as a panel; bars rise for activity.
 * Purely illustrative — no product UI, labels or figures are implied.
 */
export function ManagementDashboard({ textures }: { textures: HeroTextureSet }) {
  const store = useHeroProgress();
  const root = useRef<THREE.Group>(null);
  const frame = useRef<THREE.Group>(null);
  const header = useRef<THREE.Mesh>(null);
  const stats = useRef<THREE.Group>(null);
  const ticket = useRef<THREE.Group>(null);
  const chart = useRef<THREE.Group>(null);
  const bars = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const geo = useMemo(
    () => ({
      frame: roundedBox(FRAME.w, FRAME.h, 0.09, 0.1),
      side: roundedBox(0.52, FRAME.h - 0.2, 0.06, 0.08),
      chartPanel: roundedBox(1.62, 1.22, 0.05, 0.07),
      stat: roundedBox(0.98, 0.5, 0.04, 0.06, 2),
      bar: new THREE.BoxGeometry(0.13, 1, 0.08).translate(0, 0.5, 0),
      dot: new THREE.CylinderGeometry(0.07, 0.07, 0.03, 24).rotateX(Math.PI / 2),
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      frame: new THREE.MeshPhysicalMaterial({ color: mixHex(palette.ivory, palette.sand, 0.18), roughness: 0.6, clearcoat: 0.2 }),
      side: new THREE.MeshPhysicalMaterial({ color: palette.prussian, roughness: 0.45, clearcoat: 0.3 }),
      chartPanel: new THREE.MeshStandardMaterial({ color: palette.ivory, roughness: 0.65 }),
      stat: new THREE.MeshStandardMaterial({ color: palette.ivory, roughness: 0.65 }),
      bar: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5 }),
      dot: new THREE.MeshStandardMaterial({ color: palette.sand, roughness: 0.6 }),
      dotActive: new THREE.MeshStandardMaterial({ color: palette.coral, roughness: 0.6 }),
    }),
    [],
  );

  useEffect(() => {
    const m = bars.current;
    if (!m) return;
    const c = new THREE.Color();
    BARS.forEach((_, i) => m.setColorAt(i, c.set(i === 5 ? palette.coral : i % 2 ? palette.prussian : mixHex(palette.prussian, palette.sand, 0.55))));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    },
    [geo, mats],
  );

  useFrame(() => {
    const r = root.current;
    if (!r) return;
    const p = store.value;
    const visible = p > 5.12;
    r.visible = visible;
    if (!visible) return;

    const f = easeInOutCubic(segment(p, 5.15, 5.6));
    if (frame.current) {
      frame.current.scale.setScalar(Math.max(lerp(0.9, 1, f), 1e-4));
      frame.current.position.z = lerp(-0.6, -0.12, f);
      frame.current.visible = f > 0.001;
    }
    const h = easeInOutCubic(segment(p, 5.35, 5.7));
    if (header.current) header.current.scale.setScalar(Math.max(h, 1e-4));
    stats.current?.children.forEach((c, i) => {
      const k = easeOutBack(segment(p, 5.42 + i * 0.07, 5.72 + i * 0.07));
      c.scale.setScalar(Math.max(k, 1e-4));
    });
    if (ticket.current) {
      const k = easeInOutCubic(segment(p, 5.38, 5.82));
      ticket.current.position.x = lerp(2.6, 1.36, k);
      ticket.current.rotation.z = lerp(0.35, -0.03, k);
      ticket.current.scale.setScalar(Math.max(k, 1e-4));
    }
    if (chart.current) chart.current.scale.setScalar(Math.max(easeInOutCubic(segment(p, 5.4, 5.7)), 1e-4));
    const m = bars.current;
    if (m) {
      BARS.forEach((v, i) => {
        const k = easeOutBack(segment(p, 5.55 + i * 0.04, 5.85 + i * 0.04), 1.2);
        dummy.position.set(-0.6 + i * 0.2, -0.45, 0.06);
        dummy.scale.set(1, Math.max(v * k, 1e-4), 1);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={root} visible={false}>
      <group ref={frame}>
        <mesh geometry={geo.frame} material={mats.frame} />
        <group position={[-FRAME.w / 2 + 0.38, 0, 0.06]}>
          <mesh geometry={geo.side} material={mats.side} />
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} geometry={geo.dot} material={i === 1 ? mats.dotActive : mats.dot} position={[0, 1.1 - i * 0.36, 0.04]} />
          ))}
        </group>
      </group>
      <mesh ref={header} position={[0.3, FRAME.h / 2 - 0.3, 0.02]}>
        <planeGeometry args={[3.8, 3.8 * (96 / 1024)]} />
        <meshStandardMaterial map={textures.dashHeader} transparent roughness={0.7} />
      </mesh>
      <group ref={stats} position={[-0.66, 0.74, 0.1]}>
        {[-0.53, 0.53].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh geometry={geo.stat} material={mats.stat} />
            <mesh position={[0, 0, 0.022]}>
              <planeGeometry args={[0.98, 0.49]} />
              <meshStandardMaterial map={textures.dashStat} transparent roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={ticket} position={[1.36, 0.72, 0.34]}>
        <mesh>
          <planeGeometry args={[1.56, 1.56 * (392 / 1024)]} />
          <meshStandardMaterial map={textures.ticket} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
      </group>
      <group ref={chart} position={[1.36, -0.5, 0.06]}>
        <mesh geometry={geo.chartPanel} material={mats.chartPanel} />
        <instancedMesh ref={bars} args={[geo.bar, mats.bar, BARS.length]} frustumCulled={false} />
      </group>
    </group>
  );
}
