"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import { mixHex, palette } from "@/lib/tokens";
import { sweepBand } from "@/three/geometries/sculpt";
import { chairGeometry } from "@/three/objects/EventVenue";
import { useKit } from "./kit";
import { Platform, Tree, useInstances } from "./parts";

const TABLE = { x: -0.15, z: 0.12, len: 2.9, w: 0.54, h: 0.4, yaw: -0.06 };
const SEATS_PER_SIDE = 7;
const BLOOMS = [palette.ivory, palette.ivory, mixHex(palette.ivory, palette.sand, 0.35), palette.ivory, mixHex(palette.ivory, palette.coral, 0.25), palette.ivory, palette.sand];

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** A. WEDDINGS & VENUES — ivory arch, sheer drapes, banquet table, candles, floral stands. */
export function WeddingWorld({ index }: { index: number }) {
  const { mat, lite } = useKit();
  const store = useUniverse();
  const chairs = useRef<THREE.InstancedMesh>(null);
  const candles = useRef<THREE.InstancedMesh>(null);
  const flames = useRef<THREE.InstancedMesh>(null);
  const blooms = useRef<THREE.InstancedMesh>(null);

  const geo = useMemo(() => {
    // Monumental arch: half-ring band rising from the left edge, landing behind the table.
    const arc = new THREE.EllipseCurve(-0.5, 0, 1.95, 1.8, Math.PI, 0, true, 0);
    const pts = arc.getPoints(64).map((p) => new THREE.Vector3(p.x, p.y, -1.0));
    const arch = sweepBand(new THREE.CatmullRomCurve3(pts), { width: 0.55, thickness: 0.17, across: () => new THREE.Vector3(0, 0, 1), segments: 80 });
    // Sheer drapes: a softly pleated sheet hung under the arch.
    const drape = new THREE.PlaneGeometry(2.7, 1.4, lite ? 40 : 90, 1);
    const p = drape.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      p.setZ(i, Math.sin(x * 22) * 0.035 - x * x * 0.05);
    }
    drape.computeVertexNormals();
    drape.translate(-0.55, 0.7, -1.08);
    return { arch, drape, chair: chairGeometry() };
  }, [lite]);

  const layout = useMemo(() => {
    const r = seeded(11);
    const chairItems: { p: [number, number, number]; r: [number, number, number]; s: number }[] = [];
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < SEATS_PER_SIDE; i++) {
        const x = -TABLE.len / 2 + 0.22 + (i / (SEATS_PER_SIDE - 1)) * (TABLE.len - 0.44);
        const z = side ? -0.42 : 0.42;
        chairItems.push({ p: [x, 0, z], r: [0, side ? Math.PI : 0, 0], s: 0.56 });
      }
    }
    // Candles: a row on the table + a candlelit ledge behind it.
    const candleItems: { p: [number, number, number]; s: [number, number, number] }[] = [];
    for (let i = 0; i < 9; i++) {
      const x = -TABLE.len / 2 + 0.3 + i * ((TABLE.len - 0.6) / 8);
      const k = 0.8 + (i % 3) * 0.25;
      candleItems.push({ p: [x, TABLE.h + 0.016 + 0.08 * k, i % 2 ? 0.08 : -0.08], s: [1, k, 1] });
    }
    const ledge = lite ? 10 : 18;
    for (let i = 0; i < ledge; i++) {
      const x = -2.0 + (i / (ledge - 1)) * 3.3;
      const k = 1.2 + r() * 1.8;
      candleItems.push({ p: [x - TABLE.x, 0.14 + 0.08 * k, -0.8 - TABLE.z + (i % 2) * 0.07], s: [1.1, k, 1.1] });
    }
    const flameItems = candleItems.map((c) => ({ p: [c.p[0], c.p[1] + 0.08 * c.s[1] + 0.02, c.p[2]] as [number, number, number], s: [1, 1.5, 1] as [number, number, number] }));
    // Floral clusters: three table centrepieces + two tall stands.
    const clusters: { c: [number, number, number]; n: number; rad: number }[] = [
      { c: [-1.0, TABLE.h + 0.6, 0], n: 14, rad: 0.2 },
      { c: [0.05, TABLE.h + 0.66, 0], n: 16, rad: 0.22 },
      { c: [1.05, TABLE.h + 0.6, 0], n: 14, rad: 0.2 },
    ];
    const stands: [number, number, number][] = [
      [-1.95, 0, 0.55],
      [1.85, 0, -0.35],
    ];
    stands.forEach(([x, , z]) => clusters.push({ c: [x - TABLE.x, 1.28, z - TABLE.z], n: lite ? 16 : 24, rad: 0.34 }));
    const bloomItems: { p: [number, number, number]; s: number; c: string }[] = [];
    clusters.forEach((cl) => {
      for (let i = 0; i < cl.n; i++) {
        const a = r() * Math.PI * 2;
        const e = r() * Math.PI - Math.PI / 2;
        const d = cl.rad * (0.55 + r() * 0.45);
        bloomItems.push({
          p: [cl.c[0] + Math.cos(a) * Math.cos(e) * d * 1.2, cl.c[1] + Math.sin(e) * d * 0.75, cl.c[2] + Math.sin(a) * Math.cos(e) * d],
          s: 0.7 + r() * 0.6,
          c: BLOOMS[i % BLOOMS.length],
        });
      }
    });
    return { chairItems, candleItems, flameItems, clusters, stands, bloomItems };
  }, [lite]);

  useInstances(chairs, layout.chairItems);
  useInstances(candles, layout.candleItems);
  useInstances(flames, layout.flameItems);
  useInstances(blooms, layout.bloomItems);

  useFrame(({ clock }) => {
    if (store.reduced || lite) return;
    // Warm candle flicker (colour only — subtle, cinematic).
    const t = clock.elapsedTime;
    const f = 0.5 + Math.sin(t * 5.1) * 0.25 + Math.sin(t * 11.3) * 0.15;
    mat.flame.color.set(palette.ivory).lerp(new THREE.Color(palette.coral), 0.2 + f * 0.15);
  });

  return (
    <group>
      <Platform index={index} rx={2.5} rz={1.6} pedestal={0.55} />
      <mesh geometry={geo.arch} material={mat.ivory} castShadow receiveShadow />
      <mesh geometry={geo.drape} material={mat.sheer} />
      {/* Candle ledge */}
      <mesh position={[-0.35, 0.07, -0.8]} material={mat.plaster} castShadow receiveShadow>
        <boxGeometry args={[3.5, 0.14, 0.32]} />
      </mesh>

      <group position={[TABLE.x, 0, TABLE.z]} rotation-y={TABLE.yaw}>
        {/* Dressed banquet table */}
        <mesh position={[0, TABLE.h / 2, 0]} material={mat.cloth} castShadow receiveShadow>
          <boxGeometry args={[TABLE.len, TABLE.h, TABLE.w]} />
        </mesh>
        <mesh position={[0, TABLE.h + 0.008, 0]} material={mat.ivory} receiveShadow>
          <boxGeometry args={[TABLE.len + 0.06, 0.016, TABLE.w + 0.06]} />
        </mesh>
        <instancedMesh ref={chairs} args={[geo.chair, mat.plaster, layout.chairItems.length]} castShadow />
        <instancedMesh ref={candles} args={[undefined, mat.ivory, layout.candleItems.length]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.16, 8]} />
        </instancedMesh>
        <instancedMesh ref={flames} args={[undefined, mat.flame, layout.flameItems.length]}>
          <sphereGeometry args={[0.016, 8, 6]} />
        </instancedMesh>
        {/* Centrepiece stems */}
        {layout.clusters.slice(0, 3).map((cl, i) => (
          <mesh key={i} position={[cl.c[0], TABLE.h + 0.28, cl.c[2]]} material={mat.brass} castShadow>
            <cylinderGeometry args={[0.012, 0.03, 0.56, 8]} />
          </mesh>
        ))}
        {/* Tall floral stands */}
        {layout.stands.map(([x, , z], i) => (
          <mesh key={i} position={[x - TABLE.x, 0.55, z - TABLE.z]} material={mat.brass} castShadow>
            <cylinderGeometry args={[0.02, 0.06, 1.1, 10]} />
          </mesh>
        ))}
        <instancedMesh ref={blooms} args={[undefined, mat.bloom, layout.bloomItems.length]} castShadow>
          <icosahedronGeometry args={[0.07, 1]} />
        </instancedMesh>
      </group>
      <Tree position={[2.05, 0, 0.6]} scale={0.8} seed={3} />
    </group>
  );
}
