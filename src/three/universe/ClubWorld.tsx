"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import { mixHex, palette, tones } from "@/lib/tokens";
import { sweepBand } from "@/three/geometries/sculpt";
import { useKit } from "./kit";
import { Platform, useInstances } from "./parts";

const R = 1.08;
const H = 2.1;
const TILE = 0.19;
const FLOOR = [palette.coral, tones.coralSoft, palette.ivory, mixHex(palette.prussian, palette.coral, 0.35), tones.prussianDeep].map((c) => new THREE.Color(c));

/** C. CLUBS & NIGHTLIFE — glass rotunda with neon rings, light bars, dancefloor, balcony, rope entrance. */
export function ClubWorld({ index }: { index: number }) {
  const { mat, geo: kitGeo, lite } = useKit();
  const store = useUniverse();
  const floor = useRef<THREE.InstancedMesh>(null);
  const bars = useRef<THREE.InstancedMesh>(null);
  const dancers = useRef<THREE.InstancedMesh>(null);
  const balcony = useRef<THREE.InstancedMesh>(null);
  const ball = useRef<THREE.Mesh>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const lastTick = useRef(-1);

  // Club-only light materials (pulse independently of the rest of the sculpture).
  const neon = useMemo(
    () => ({
      ring: new THREE.MeshBasicMaterial({ color: tones.coralSoft, toneMapped: false }),
      bar: new THREE.MeshBasicMaterial({ color: tones.coralSoft, toneMapped: false }),
      interior: new THREE.MeshStandardMaterial({ color: tones.prussianDeep, roughness: 0.55, side: THREE.BackSide }),
      tile: new THREE.MeshBasicMaterial({ toneMapped: false }),
    }),
    [],
  );
  useEffect(() => () => Object.values(neon).forEach((m) => m.dispose()), [neon]);

  const geo = useMemo(() => {
    const swoosh = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.3, 0.15, -0.4),
      new THREE.Vector3(-1.75, 1.45, -1.25),
      new THREE.Vector3(-0.35, 2.15, -1.6),
      new THREE.Vector3(1.3, 2.0, -1.35),
      new THREE.Vector3(2.2, 1.2, -0.7),
      new THREE.Vector3(2.05, 0.3, 0.05),
    ]);
    const z = new THREE.Vector3(0, 0, 1);
    return {
      rope: new THREE.TubeGeometry(
        new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.38, 0.31, 1.3), new THREE.Vector3(0, 0.16, 1.34), new THREE.Vector3(0.38, 0.31, 1.3)),
        20,
        0.014,
        6,
        false,
      ),
      swoosh: sweepBand(swoosh, {
        width: (u) => 0.2 + Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.72,
        thickness: 0.13,
        across: (_, t) => new THREE.Vector3().crossVectors(t, z),
        segments: 120,
      }),
    };
  }, []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const tiles = useMemo(() => {
    const out: { p: [number, number, number] }[] = [];
    for (let i = -5; i <= 5; i++)
      for (let j = -5; j <= 5; j++) {
        const x = i * (TILE + 0.02);
        const z = j * (TILE + 0.02);
        if (Math.hypot(x, z) < R - 0.12) out.push({ p: [x, 0.012, z] });
      }
    return out;
  }, []);
  const barItems = useMemo(() => {
    const n = lite ? 8 : 12;
    return Array.from({ length: n }, (_, i) => {
        const th = Math.PI / 2 + 0.25 + (i / (n - 1)) * (Math.PI - 0.5);
        return { p: [Math.sin(th) * (R - 0.06), 1.05, Math.cos(th) * (R - 0.06)] as [number, number, number], r: [0, th, 0] as [number, number, number] };
    });
  }, [lite]);
  const dancerItems = useMemo(() => {
    const out: { p: [number, number, number]; r: [number, number, number]; s: number }[] = [];
    const n = lite ? 10 : 18;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996;
      const d = 0.25 + Math.sqrt(i / n) * 0.62;
      out.push({ p: [Math.cos(a) * d, 0.02, Math.sin(a) * d + 0.1], r: [0, a, 0], s: 0.27 });
    }
    return out;
  }, [lite]);
  const balconyItems = useMemo(
    () =>
      Array.from({ length: 13 }, (_, i) => {
        const th = Math.PI / 2 + 0.2 + (i / 12) * (Math.PI - 0.4);
        return { p: [Math.sin(th) * 0.98, 1.08, Math.cos(th) * 0.98] as [number, number, number], r: [0, th + Math.PI, 0] as [number, number, number], s: 0.25 };
      }),
    [],
  );
  useInstances(bars, barItems);
  useInstances(dancers, dancerItems);
  useInstances(balcony, balconyItems);
  useInstances(floor, tiles);

  const paint = (t: number) => {
    const m = floor.current;
    if (!m) return;
    tiles.forEach((tile, i) => {
      const [x, , z] = tile.p;
      const wave = Math.sin(Math.hypot(x, z) * 6 - t * 2.6) + Math.sin(x * 5 + t * 1.2);
      const idx = ((Math.floor((wave + 2) * 1.25) % FLOOR.length) + FLOOR.length) % FLOOR.length;
      m.setColorAt(i, FLOOR[idx]);
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- paint reads refs only
  useEffect(() => paint(0), [tiles]);

  useFrame(({ clock }) => {
    const t = store.reduced ? 0 : clock.elapsedTime;
    const tick = Math.floor(t * 6);
    if (tick !== lastTick.current && !lite) {
      paint(t);
      lastTick.current = tick;
    }
    // Neon breathes between soft coral and ivory-hot.
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.8);
    neon.ring.color.set(tones.coralSoft).lerp(new THREE.Color(palette.ivory), pulse * 0.6);
    neon.bar.color.set(palette.coral).lerp(new THREE.Color(tones.coralSoft), 0.5 + 0.5 * Math.sin(t * 2.6 + 1));
    rings.current.forEach((r, i) => r && (r.rotation.z = t * (i ? -0.25 : 0.18)));
    if (ball.current) ball.current.rotation.y = t * 0.6;
  });

  return (
    <group>
      <Platform index={index} rx={1.85} rz={1.65} top={mat.prussian} pedestal={0.4} />
      <mesh geometry={geo.swoosh} material={mat.prussian} castShadow receiveShadow />

      <group position={[0, 0, -0.12]}>
        {/* Dancefloor */}
        <mesh position={[0, 0.005, 0]} material={mat.prussianMatte} receiveShadow>
          <cylinderGeometry args={[R + 0.06, R + 0.06, 0.02, 64]} />
        </mesh>
        <instancedMesh ref={floor} args={[undefined, neon.tile, tiles.length]}>
          <boxGeometry args={[TILE, 0.02, TILE]} />
        </instancedMesh>
        {/* Interior shell (back half) + light bars */}
        <mesh position={[0, H / 2, 0]} material={neon.interior}>
          <cylinderGeometry args={[R, R, H, 64, 1, true, Math.PI / 2, Math.PI]} />
        </mesh>
        <instancedMesh ref={bars} args={[undefined, neon.bar, barItems.length]}>
          <boxGeometry args={[0.035, 1.55, 0.02]} />
        </instancedMesh>
        {/* Balcony + guests */}
        <mesh position={[0, 1.0, 0]} rotation-x={Math.PI / 2} material={mat.prussian} castShadow>
          <torusGeometry args={[R - 0.02, 0.045, 10, 72]} />
        </mesh>
        <mesh position={[0, 1.035, 0]} rotation-x={Math.PI / 2} material={neon.ring}>
          <torusGeometry args={[R + 0.035, 0.014, 6, 96]} />
        </mesh>
        <mesh position={[0, 1.14, 0]} material={mat.glass}>
          <cylinderGeometry args={[R + 0.02, R + 0.02, 0.24, 64, 1, true]} />
        </mesh>
        <instancedMesh ref={balcony} args={[kitGeo.figure, mat.crowd, balconyItems.length]} />
        <instancedMesh ref={dancers} args={[kitGeo.figureUp, mat.crowd, dancerItems.length]} castShadow />
        {/* Ceiling + neon rings */}
        <mesh position={[0, H - 0.06, 0]} material={mat.prussianMatte}>
          <cylinderGeometry args={[R, R, 0.1, 64]} />
        </mesh>
        {[0.82, 0.58].map((r, i) => (
          <mesh key={r} ref={(el) => void (rings.current[i] = el)} position={[0, H - 0.2 - i * 0.07, 0]} rotation-x={Math.PI / 2} material={neon.ring}>
            <torusGeometry args={[r, 0.032, 10, 96]} />
          </mesh>
        ))}
        <mesh position={[0, H + 0.08, 0]} material={mat.ivory} castShadow receiveShadow>
          <cylinderGeometry args={[R + 0.16, R + 0.12, 0.18, 72]} />
        </mesh>
        <mesh position={[0, H + 0.17, 0]} rotation-x={Math.PI / 2} material={mat.steel}>
          <torusGeometry args={[R + 0.12, 0.035, 10, 96]} />
        </mesh>
        {/* Glass rotunda (front) */}
        <mesh position={[0, H / 2, 0]} material={mat.glass}>
          <cylinderGeometry args={[R + 0.1, R + 0.1, H, 64, 1, true, -Math.PI / 2, Math.PI]} />
        </mesh>
        {[-0.95, -0.35, 0.35, 0.95].map((a) => (
          <mesh key={a} position={[Math.sin(a) * (R + 0.1), H / 2, Math.cos(a) * (R + 0.1)]} material={mat.steel}>
            <cylinderGeometry args={[0.018, 0.018, H, 8]} />
          </mesh>
        ))}
        {/* DJ booth */}
        <mesh position={[0, 0.2, -0.62]} material={mat.prussian} castShadow>
          <boxGeometry args={[0.7, 0.36, 0.26]} />
        </mesh>
        <mesh position={[0, 0.3, -0.485]} material={mat.neonCoral}>
          <boxGeometry args={[0.7, 0.025, 0.005]} />
        </mesh>
        <mesh ref={ball} position={[0, 1.5, 0]} material={mat.steel} castShadow>
          <icosahedronGeometry args={[0.15, 2]} />
        </mesh>
        <mesh position={[0, 1.3, -0.5]} scale={[2.3, 1.9, 1]} geometry={kitGeo.plane} material={mat.glowCoral} />
      </group>

      {/* Rope entrance — guest access */}
      {[-0.38, 0.38].map((x) => (
        <group key={x} position={[x, 0, 1.3]}>
          <mesh position={[0, 0.16, 0]} material={mat.brass} castShadow>
            <cylinderGeometry args={[0.018, 0.024, 0.32, 10]} />
          </mesh>
          <mesh position={[0, 0.33, 0]} material={mat.brass}>
            <sphereGeometry args={[0.03, 12, 10]} />
          </mesh>
        </group>
      ))}
      <mesh geometry={geo.rope} material={mat.coral} />
    </group>
  );
}
