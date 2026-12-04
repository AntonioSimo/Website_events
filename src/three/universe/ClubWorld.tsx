"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import { mixHex, palette, tones } from "@/lib/tokens";

const N = 7;
const TILE = 0.2;
const GAP = 0.024;
const FLOOR = [palette.coral, tones.coralSoft, palette.ivory, mixHex(palette.prussian, palette.sand, 0.35)].map((c) => new THREE.Color(c));

/** C. CLUBS & NIGHTLIFE — glowing dancefloor, DJ booth, mirror ball, lasers, rope entrance, wristband. */
export function ClubWorld({ band, tag, lite }: { band: THREE.Texture; tag: THREE.Texture; lite: boolean }) {
  const store = useUniverse();
  const floor = useRef<THREE.InstancedMesh>(null);
  const ball = useRef<THREE.Mesh>(null);
  const lasers = useRef<THREE.Group>(null);
  const wrist = useRef<THREE.Group>(null);
  const lastTick = useRef(-1);

  const rope = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.38, 0.33, 0.98), new THREE.Vector3(0, 0.16, 1.02), new THREE.Vector3(0.38, 0.33, 0.98));
    return new THREE.TubeGeometry(curve, 24, 0.014, 8, false);
  }, []);
  const bandTex = useMemo(() => {
    const t = band.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(1, 1);
    t.needsUpdate = true;
    return t;
  }, [band]);

  const d = useMemo(() => new THREE.Object3D(), []);
  const paint = (t: number) => {
    const m = floor.current;
    if (!m) return;
    for (let i = 0; i < N * N; i++) {
      const cx = (i % N) - (N - 1) / 2;
      const cz = Math.floor(i / N) - (N - 1) / 2;
      if (lastTick.current < 0) {
        d.position.set(cx * (TILE + GAP), 0.012, cz * (TILE + GAP) + 0.05);
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
      }
      const wave = Math.sin(Math.hypot(cx, cz) * 1.3 - t * 2.4) + Math.sin(cx * 0.9 + t * 1.1);
      const idx = ((Math.floor((wave + 2) * 1.2) % FLOOR.length) + FLOOR.length) % FLOOR.length;
      m.setColorAt(i, FLOOR[idx]);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };

  useFrame(({ clock }) => {
    const t = store.reduced ? 0 : clock.elapsedTime;
    // Re-colour the floor ~6× per second (cheap, reads as a lighting program).
    const tick = Math.floor(t * 6);
    if (tick !== lastTick.current) {
      paint(lite ? 0 : t);
      lastTick.current = tick;
    }
    if (ball.current) ball.current.rotation.y = t * 0.6;
    if (lasers.current && !lite) {
      lasers.current.children.forEach((l, i) => {
        l.rotation.z = (i - 1.5) * 0.32 + Math.sin(t * 1.4 + i) * 0.22;
        l.rotation.x = -0.35 + Math.sin(t * 0.9 + i * 0.7) * 0.18;
      });
    }
    if (wrist.current) {
      wrist.current.position.y = 1.2 + Math.sin(t * 1.0 + 1) * 0.07;
      wrist.current.rotation.set(0.5 + Math.sin(t * 0.6) * 0.1, t * 0.35, -0.25);
    }
  });

  return (
    <group>
      <instancedMesh ref={floor} args={[undefined, undefined, N * N]} receiveShadow>
        <boxGeometry args={[TILE, 0.02, TILE]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {/* DJ booth */}
      <group position={[0, 0, -0.78]}>
        <mesh position={[0, 0.19, 0]} castShadow>
          <boxGeometry args={[0.95, 0.38, 0.32]} />
          <meshPhysicalMaterial color={tones.prussianDeep} roughness={0.35} clearcoat={0.6} />
        </mesh>
        <mesh position={[0, 0.2, 0.162]}>
          <planeGeometry args={[0.95, 0.04]} />
          <meshBasicMaterial color={palette.coral} toneMapped={false} />
        </mesh>
        {[-0.24, 0.24].map((x) => (
          <mesh key={x} position={[x, 0.39, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.02, 32]} />
            <meshStandardMaterial color={palette.sand} roughness={0.3} metalness={0.6} />
          </mesh>
        ))}
      </group>
      {/* Lasers from the booth */}
      {!lite && (
        <group ref={lasers} position={[0, 0.4, -0.78]}>
          {[0, 1, 2, 3].map((i) => (
            <group key={i}>
              <mesh position={[0, 0.55, 0]}>
                <cylinderGeometry args={[0.006, 0.006, 1.1, 6]} />
                <meshBasicMaterial color={i % 2 ? palette.coral : tones.coralSoft} transparent opacity={0.75} toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>
      )}
      {/* Mirror ball */}
      <mesh ref={ball} position={[0, 1.55, 0]} castShadow>
        <icosahedronGeometry args={[0.2, 2]} />
        <meshStandardMaterial color={palette.ivory} roughness={0.12} metalness={1} flatShading />
      </mesh>
      {/* Rope entrance — access management */}
      {[-0.4, 0.4].map((x) => (
        <group key={x} position={[x, 0, 0.98]}>
          <mesh position={[0, 0.17, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.022, 0.34, 12]} />
            <meshStandardMaterial color={palette.sand} roughness={0.25} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.355, 0]}>
            <sphereGeometry args={[0.03, 12, 10]} />
            <meshStandardMaterial color={palette.sand} roughness={0.25} metalness={0.8} />
          </mesh>
        </group>
      ))}
      <mesh geometry={rope} castShadow>
        <meshStandardMaterial color={palette.coral} roughness={0.7} />
      </mesh>
      {/* Floating wristband — the hero's pass returns */}
      <group ref={wrist} position={[0.62, 1.2, 0.35]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.27, 0.27, 0.1, 48, 1, true]} />
          <meshStandardMaterial map={bandTex} roughness={0.75} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 0.285]}>
          <boxGeometry args={[0.2, 0.1, 0.025]} />
          <meshStandardMaterial map={tag} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}
