"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { easeInOutCubic, easeOutBack, lerp, segment, smoothstep } from "@/animations/core/math";
import { useHeroProgress } from "@/animations/hero/heroProgress";
import { mixHex, palette, tones } from "@/lib/tokens";
import { CALENDAR, tilePosition } from "@/three/textures/proceduralTextures";

const SEATS = 6;
const HOME = { x: 0, y: -1.02, z: 0.55, rx: 0.42, s: 1 };
const bookedIndex = CALENDAR.bookedDay - 1 + CALENDAR.firstDayOffset;
const [TILE_X, TILE_Y] = tilePosition(bookedIndex);

export function chairGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const seat = new THREE.BoxGeometry(0.36, 0.045, 0.34);
  seat.translate(0, 0.42, 0);
  parts.push(seat);
  for (const [x, z] of [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]]) {
    const leg = new THREE.CylinderGeometry(0.014, 0.012, 0.42, 6);
    leg.translate(x, 0.21, z);
    parts.push(leg);
  }
  for (let i = 0; i < 5; i++) {
    const rod = new THREE.CylinderGeometry(0.011, 0.011, 0.42, 6);
    rod.translate(-0.15 + i * 0.075, 0.65, 0.15);
    parts.push(rod);
  }
  const rail = new THREE.BoxGeometry(0.36, 0.05, 0.035);
  rail.translate(0, 0.87, 0.15);
  parts.push(rail);
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}

export function clothGeometry() {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.14, 0.0),
    new THREE.Vector2(1.1, 0.25),
    new THREE.Vector2(1.06, 0.55),
    new THREE.Vector2(1.03, 0.7),
    new THREE.Vector2(1.0, 0.735),
    new THREE.Vector2(0.0, 0.74),
  ];
  return new THREE.LatheGeometry(pts, 72);
}

function glassGeometry() {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.008, 0.012),
    new THREE.Vector2(0.008, 0.1),
    new THREE.Vector2(0.04, 0.13),
    new THREE.Vector2(0.045, 0.2),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

/**
 * STAGE 05 — THE VENUE: an elegant round wedding / private-dinner table.
 * Assembles piece by piece from the headphone cups, then (05→06) tilts to a
 * top-down view and shrinks onto the booked date of the calendar.
 */
export function EventVenue() {
  const store = useHeroProgress();
  const root = useRef<THREE.Group>(null);
  const floor = useRef<THREE.Mesh>(null);
  const cloth = useRef<THREE.Group>(null);
  const settings = useRef<THREE.Group>(null);
  const chairs = useRef<THREE.InstancedMesh>(null);
  const centre = useRef<THREE.Group>(null);

  const geo = useMemo(() => ({ chair: chairGeometry(), cloth: clothGeometry(), glass: glassGeometry() }), []);
  const mats = useMemo(
    () => ({
      floor: new THREE.MeshStandardMaterial({ color: mixHex(palette.ivory, palette.sand, 0.55), roughness: 0.95 }),
      cloth: new THREE.MeshStandardMaterial({ color: palette.ivory, roughness: 0.9, side: THREE.DoubleSide }),
      runner: new THREE.MeshStandardMaterial({ color: palette.sand, roughness: 0.8 }),
      plate: new THREE.MeshPhysicalMaterial({ color: palette.ivory, roughness: 0.25, clearcoat: 0.6 }),
      charger: new THREE.MeshStandardMaterial({ color: palette.sand, roughness: 0.3, metalness: 0.65 }),
      napkin: new THREE.MeshStandardMaterial({ color: palette.coral, roughness: 0.9 }),
      glass: new THREE.MeshPhysicalMaterial({ color: palette.ivory, roughness: 0.08, transparent: true, opacity: 0.45, clearcoat: 1 }),
      chair: new THREE.MeshStandardMaterial({ color: mixHex(palette.sand, palette.prussian, 0.12), roughness: 0.45, metalness: 0.35 }),
      vase: new THREE.MeshPhysicalMaterial({ color: palette.prussian, roughness: 0.3, clearcoat: 0.5 }),
      candle: new THREE.MeshStandardMaterial({ color: palette.ivory, roughness: 0.7 }),
      flame: new THREE.MeshBasicMaterial({ color: tones.coralSoft }),
      blooms: [palette.ivory, palette.coral, tones.coralSoft, palette.ivory, palette.sand].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }),
      ),
    }),
    [],
  );

  useEffect(() => {
    const m = chairs.current;
    if (!m) return;
    const d = new THREE.Object3D();
    for (let i = 0; i < SEATS; i++) {
      const a = (i / SEATS) * Math.PI * 2 + Math.PI / SEATS;
      d.position.set(Math.sin(a) * 1.42, 0, Math.cos(a) * 1.42);
      d.rotation.set(0, a, 0);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => (Array.isArray(m) ? m.forEach((x) => x.dispose()) : m.dispose()));
    },
    [geo, mats],
  );

  useFrame(() => {
    const r = root.current;
    if (!r) return;
    const p = store.value;
    const visible = p > 3.12 && p < 5.4;
    r.visible = visible;
    if (!visible) return;

    // Assembly (04→05)
    const aFloor = easeOutBack(segment(p, 3.15, 3.45), 1.1);
    const aCloth = smoothstep(3.25, 3.55, p);
    const aSet = segment(p, 3.42, 3.78);
    const aCentre = easeOutBack(segment(p, 3.55, 3.88));
    floor.current?.scale.set(Math.max(aFloor, 1e-4), 1, Math.max(aFloor, 1e-4));
    if (cloth.current) cloth.current.scale.set(Math.max(aCloth, 1e-4), Math.max(aCloth, 1e-4), Math.max(aCloth, 1e-4));
    if (settings.current) {
      settings.current.children.forEach((c, i) => {
        const k = easeOutBack(segment(aSet, i * 0.08, 0.55 + i * 0.08));
        c.scale.setScalar(Math.max(k, 1e-4));
      });
    }
    if (chairs.current) {
      const k = easeInOutCubic(segment(p, 3.38, 3.8));
      chairs.current.scale.setScalar(Math.max(k, 1e-4));
      chairs.current.position.y = lerp(-0.4, 0, k);
    }
    centre.current?.scale.setScalar(Math.max(aCentre, 1e-4));

    // Booked (05→06): top-down, onto the date tile
    const b = easeInOutCubic(segment(p, 4.15, 4.68));
    const out = smoothstep(5.1, 5.35, p);
    r.position.set(lerp(HOME.x, TILE_X, b), lerp(HOME.y, TILE_Y - 0.02, b), lerp(HOME.z, 0.16, b));
    r.rotation.set(lerp(HOME.rx, Math.PI / 2, b), b * 0.6, 0);
    const s = lerp(HOME.s, 0.095, b) * (1 - out);
    r.scale.setScalar(Math.max(s, 1e-4));
  });

  return (
    <group ref={root} visible={false}>
      <mesh ref={floor} material={mats.floor} position={[0, -0.03, 0]}>
        <cylinderGeometry args={[1.85, 1.85, 0.06, 96]} />
      </mesh>
      <group ref={cloth}>
        <mesh geometry={geo.cloth} material={mats.cloth} />
        <mesh material={mats.runner} position={[0, 0.745, 0]} rotation-y={0.5}>
          <boxGeometry args={[2.0, 0.006, 0.34]} />
        </mesh>
      </group>
      <group ref={settings}>
        {Array.from({ length: SEATS }).map((_, i) => {
          const a = (i / SEATS) * Math.PI * 2 + Math.PI / SEATS;
          const x = Math.sin(a) * 0.72;
          const z = Math.cos(a) * 0.72;
          return (
            <group key={i} position={[x, 0.75, z]} rotation-y={a}>
              <mesh material={mats.charger}>
                <cylinderGeometry args={[0.19, 0.19, 0.012, 40]} />
              </mesh>
              <mesh material={mats.plate} position={[0, 0.012, 0]}>
                <cylinderGeometry args={[0.15, 0.13, 0.018, 40]} />
              </mesh>
              <mesh material={mats.napkin} position={[0, 0.03, 0]} rotation-y={0.6}>
                <boxGeometry args={[0.1, 0.02, 0.17]} />
              </mesh>
              <mesh geometry={geo.glass} material={mats.glass} position={[0.16, 0, -0.17]} />
            </group>
          );
        })}
      </group>
      <instancedMesh ref={chairs} args={[geo.chair, mats.chair, SEATS]} />
      <group ref={centre} position={[0, 0.75, 0]}>
        <mesh material={mats.vase} position={[0, 0.11, 0]}>
          <cylinderGeometry args={[0.1, 0.13, 0.22, 32]} />
        </mesh>
        {Array.from({ length: 16 }).map((_, i) => {
          const a = i * 2.4;
          const rr = 0.06 + (i % 4) * 0.045;
          return (
            <mesh key={i} material={mats.blooms[i % mats.blooms.length]} position={[Math.cos(a) * rr, 0.27 + (i % 3) * 0.05, Math.sin(a) * rr]}>
              <sphereGeometry args={[0.065 + (i % 2) * 0.02, 14, 10]} />
            </mesh>
          );
        })}
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          return (
            <group key={i} position={[Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36]}>
              <mesh material={mats.candle} position={[0, 0.1 + (i % 2) * 0.03, 0]}>
                <cylinderGeometry args={[0.022, 0.022, 0.2 + (i % 2) * 0.06, 12]} />
              </mesh>
              <mesh material={mats.flame} position={[0, 0.23 + (i % 2) * 0.06, 0]}>
                <sphereGeometry args={[0.022, 10, 8]} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}
