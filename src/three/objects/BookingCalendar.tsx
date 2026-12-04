"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { easeInOutCubic, easeOutBack, lerp, segment, smoothstep } from "@/animations/core/math";
import { useHeroProgress } from "@/animations/hero/heroProgress";
import { mixHex, palette } from "@/lib/tokens";
import { roundedBox } from "@/three/geometries/roundedBox";
import { CALENDAR, tilePosition, type HeroTextureSet } from "@/three/textures/proceduralTextures";

const TILE_COUNT = CALENDAR.cols * CALENDAR.rows;
const BOOKED = CALENDAR.bookedDay - 1 + CALENDAR.firstDayOffset;
const BUSY = [5, 6, 19, 26].map((d) => d - 1 + CALENDAR.firstDayOffset);
const [BX, BY] = tilePosition(BOOKED);
// -0.42 is provided by the morphing sheet itself (the arch becomes that ring).
const RING_X = [-1.25, 0.42, 1.25];

/** Where the calendar sits once it becomes a panel of the dashboard (stage 07). */
export const CALENDAR_IN_DASHBOARD = { x: -0.66, y: -0.36, z: 0.16, s: 0.5 };

/**
 * STAGE 06 — THE BOOKING: an illustrative 3D booking calendar.
 * Date tiles cascade in from the booked date (where the venue landed);
 * booking cards and time slots float in front for layered depth.
 */
export function BookingCalendar({ textures }: { textures: HeroTextureSet }) {
  const store = useHeroProgress();
  const root = useRef<THREE.Group>(null);
  const panel = useRef<THREE.Group>(null);
  const tiles = useRef<THREE.InstancedMesh>(null);
  const rings = useRef<THREE.Group>(null);
  const cards = useRef<(THREE.Group | null)[]>([]);
  const slots = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const geo = useMemo(
    () => ({
      panel: roundedBox(CALENDAR.panelW, CALENDAR.panelH, 0.12, 0.09),
      tile: roundedBox(CALENDAR.tileW, CALENDAR.tileH, 0.06, 0.04, 2),
      card: roundedBox(1.32, 0.5, 0.05, 0.06, 2),
      slot: roundedBox(0.66, 0.22, 0.04, 0.11, 2),
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      panel: new THREE.MeshPhysicalMaterial({ color: palette.ivory, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.6 }),
      tile: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }),
      ring: new THREE.MeshStandardMaterial({ color: palette.sand, roughness: 0.3, metalness: 0.75 }),
      card: new THREE.MeshStandardMaterial({ color: palette.ivory, roughness: 0.6 }),
    }),
    [],
  );

  // Per-tile colour: booked coral, busy sand, free ivory-sand, outside-month faded.
  useEffect(() => {
    const m = tiles.current;
    if (!m) return;
    const c = new THREE.Color();
    for (let i = 0; i < TILE_COUNT; i++) {
      const day = i - CALENDAR.firstDayOffset + 1;
      const inMonth = day >= 1 && day <= CALENDAR.days;
      const hex =
        i === BOOKED
          ? palette.coral
          : BUSY.includes(i)
            ? palette.sand
            : inMonth
              ? mixHex(palette.ivory, palette.sand, 0.35)
              : mixHex(palette.ivory, palette.sand, 0.12);
      m.setColorAt(i, c.set(hex));
    }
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
    const visible = p > 4.18;
    r.visible = visible;
    if (!visible) return;

    // Panel arrives (05→06)
    const a = easeInOutCubic(segment(p, 4.2, 4.72));
    // Into the dashboard (06→07)
    const d = easeInOutCubic(segment(p, 5.15, 5.75));
    const D = CALENDAR_IN_DASHBOARD;
    r.position.set(lerp(0, D.x, d), lerp(-0.35 * (1 - a), D.y, d), lerp(0, D.z, d));
    r.scale.setScalar(lerp(1, D.s, d));
    if (panel.current) {
      panel.current.rotation.x = lerp(-0.55, 0, a);
      panel.current.scale.setScalar(Math.max(lerp(0.75, 1, a), 1e-4));
      panel.current.visible = a > 0.001;
    }

    // Tiles cascade outward from the booked date
    const m = tiles.current;
    if (m) {
      for (let i = 0; i < TILE_COUNT; i++) {
        const [x, y] = tilePosition(i);
        const dist = Math.hypot(x - BX, y - BY);
        const k = i === BOOKED ? smoothstep(4.5, 4.62, p) : easeOutBack(segment(p, 4.32 + dist * 0.1, 4.55 + dist * 0.1), 1.6);
        dummy.position.set(x, y, 0.09 + (1 - k) * 0.25);
        dummy.scale.setScalar(Math.max(k, 1e-4));
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }

    const ringK = easeOutBack(segment(p, 4.55, 4.85)) * (1 - smoothstep(5.1, 5.35, p));
    rings.current?.children.forEach((c) => c.scale.setScalar(Math.max(ringK, 1e-4)));

    const extrasOut = 1 - smoothstep(5.12, 5.4, p);
    cards.current.forEach((c, i) => {
      if (!c) return;
      const k = easeInOutCubic(segment(p, 4.58 + i * 0.08, 4.92 + i * 0.08));
      const s = k * extrasOut;
      c.visible = s > 0.002;
      c.scale.setScalar(Math.max(s, 1e-4));
      const dir = i === 0 ? 1 : -1;
      c.position.x = (i === 0 ? 1.62 : -1.58) + dir * (1 - k) * 0.7;
    });
    if (slots.current) {
      slots.current.children.forEach((c, i) => {
        const k = easeOutBack(segment(p, 4.66 + i * 0.06, 4.92 + i * 0.06)) * extrasOut;
        c.scale.setScalar(Math.max(k, 1e-4));
      });
    }
  });

  const gw = CALENDAR.cols * CALENDAR.tileW + (CALENDAR.cols - 1) * CALENDAR.gap;
  const gh = CALENDAR.rows * CALENDAR.tileH + (CALENDAR.rows - 1) * CALENDAR.gap;

  return (
    <group ref={root} visible={false}>
      <group ref={panel}>
        <mesh geometry={geo.panel} material={mats.panel} />
        <mesh position={[0, CALENDAR.panelH / 2 - 0.42, 0.065]}>
          <planeGeometry args={[CALENDAR.panelW - 0.3, (CALENDAR.panelW - 0.3) * (180 / 1024)]} />
          <meshStandardMaterial map={textures.calendarHeader} transparent roughness={0.7} />
        </mesh>
        <instancedMesh ref={tiles} args={[geo.tile, mats.tile, TILE_COUNT]} frustumCulled={false} />
        <mesh position={[0, CALENDAR.gridY, 0.125]}>
          <planeGeometry args={[gw, gh]} />
          <meshBasicMaterial map={textures.calendarDays} transparent toneMapped={false} />
        </mesh>
        <group ref={rings} position={[0, CALENDAR.panelH / 2, 0]}>
          {RING_X.map((x) => (
            <mesh key={x} material={mats.ring} position={[x, 0, 0]} rotation-y={Math.PI / 2}>
              <torusGeometry args={[0.15, 0.022, 10, 32]} />
            </mesh>
          ))}
        </group>
      </group>

      {[textures.cardTime, textures.cardDate].map((map, i) => (
        <group
          key={i}
          ref={(el) => void (cards.current[i] = el)}
          position={[i === 0 ? 1.62 : -1.58, i === 0 ? -0.05 : -1.0, i === 0 ? 0.55 : 0.42]}
          rotation={[0, i === 0 ? -0.22 : 0.2, i === 0 ? 0.03 : -0.04]}
          visible={false}
        >
          <mesh geometry={geo.card} material={mats.card} />
          <mesh position={[0, 0, 0.027]}>
            <planeGeometry args={[1.32, 0.5]} />
            <meshStandardMaterial map={map} transparent roughness={0.6} />
          </mesh>
        </group>
      ))}

      <group ref={slots} position={[2.0, 0.78, 0.3]} rotation-y={-0.25}>
        {textures.slots.map((map, i) => (
          <group key={i} position={[0, -i * 0.3, 0]}>
            <mesh position={[0, 0, 0.021]}>
              <planeGeometry args={[0.66, 0.22]} />
              <meshStandardMaterial map={map} transparent roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
