"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import { mixHex, palette, tones } from "@/lib/tokens";
import { chairGeometry, clothGeometry } from "@/three/objects/EventVenue";

const SEATS = 6;
const BLOOM_COLORS = [palette.ivory, palette.coral, tones.coralSoft, palette.ivory, palette.sand];

/** A. WEDDINGS & VENUES — dressed round table, floral arch, festoon lights, cake. */
export function WeddingWorld({ lite }: { lite: boolean }) {
  const store = useUniverse();
  const chairs = useRef<THREE.InstancedMesh>(null);
  const plates = useRef<THREE.InstancedMesh>(null);
  const blooms = useRef<THREE.InstancedMesh>(null);
  const bulbs = useRef<THREE.InstancedMesh>(null);
  const bulbMat = useRef<THREE.MeshBasicMaterial>(null);

  const geo = useMemo(() => ({ chair: chairGeometry(), cloth: clothGeometry() }), []);
  const arch = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const n = lite ? 22 : 34;
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1)) * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.78, Math.sin(a) * 0.95, 0));
    }
    return pts;
  }, [lite]);
  const festoon = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const n = 15;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const x = -0.95 + u * 1.9;
      pts.push(new THREE.Vector3(x, 1.12 - Math.sin(u * Math.PI) * 0.26, 0.38));
    }
    return pts;
  }, []);

  useEffect(() => {
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < SEATS; i++) {
      const a = (i / SEATS) * Math.PI * 2 + Math.PI / SEATS;
      d.position.set(Math.sin(a) * 0.78, 0, Math.cos(a) * 0.78);
      d.rotation.set(0, a, 0);
      d.scale.setScalar(0.55);
      d.updateMatrix();
      chairs.current?.setMatrixAt(i, d.matrix);
      d.position.set(Math.sin(a) * 0.38, 0.415, Math.cos(a) * 0.38);
      d.scale.setScalar(1);
      d.updateMatrix();
      plates.current?.setMatrixAt(i, d.matrix);
    }
    arch.forEach((p, i) => {
      d.position.set(p.x, p.y + 0.02, -0.72 + (i % 2) * 0.03);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(0.7 + ((i * 7) % 5) * 0.12);
      d.updateMatrix();
      blooms.current?.setMatrixAt(i, d.matrix);
      blooms.current?.setColorAt(i, c.set(BLOOM_COLORS[i % BLOOM_COLORS.length]));
    });
    festoon.forEach((p, i) => {
      d.position.copy(p);
      d.scale.setScalar(1);
      d.updateMatrix();
      bulbs.current?.setMatrixAt(i, d.matrix);
    });
    [chairs, plates, blooms, bulbs].forEach((r) => {
      if (!r.current) return;
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
    });
  }, [arch, festoon]);

  useFrame(({ clock }) => {
    if (!bulbMat.current || store.reduced) return;
    // Warm flicker of the festoon (subtle, cinematic — not a blink).
    const f = 0.85 + Math.sin(clock.elapsedTime * 3.1) * 0.05 + Math.sin(clock.elapsedTime * 7.3) * 0.03;
    bulbMat.current.color.set(tones.coralSoft).lerp(new THREE.Color(palette.ivory), f - 0.6);
  });

  return (
    <group>
      {/* Dressed table */}
      <group scale={0.55}>
        <mesh geometry={geo.cloth} castShadow receiveShadow>
          <meshStandardMaterial color={palette.ivory} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <instancedMesh ref={plates} args={[undefined, undefined, SEATS]} castShadow>
        <cylinderGeometry args={[0.08, 0.07, 0.012, 24]} />
        <meshPhysicalMaterial color={palette.ivory} roughness={0.25} clearcoat={0.6} />
      </instancedMesh>
      <instancedMesh ref={chairs} args={[geo.chair, undefined, SEATS]} castShadow>
        <meshStandardMaterial color={mixHex(palette.sand, palette.prussian, 0.12)} roughness={0.45} metalness={0.35} />
      </instancedMesh>
      <group position={[0, 0.41, 0]}>
        <mesh position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.065, 0.14, 24]} />
          <meshPhysicalMaterial color={palette.prussian} roughness={0.3} clearcoat={0.5} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <mesh key={i} position={[Math.cos(i * 2.4) * 0.07, 0.17 + (i % 3) * 0.03, Math.sin(i * 2.4) * 0.07]} castShadow>
            <sphereGeometry args={[0.045, 12, 10]} />
            <meshStandardMaterial color={BLOOM_COLORS[i % BLOOM_COLORS.length]} roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Floral arch */}
      <mesh position={[0, 0.02, -0.72]} castShadow>
        <torusGeometry args={[0.86, 0.022, 10, 64, Math.PI]} />
        <meshStandardMaterial color={palette.sand} roughness={0.35} metalness={0.5} />
      </mesh>
      {[-0.86, 0.86].map((x) => (
        <mesh key={x} position={[x, -0.01, -0.72]}>
          <cylinderGeometry args={[0.03, 0.03, 0.05, 12]} />
          <meshStandardMaterial color={palette.sand} roughness={0.4} metalness={0.5} />
        </mesh>
      ))}
      <instancedMesh ref={blooms} args={[undefined, undefined, arch.length]} castShadow>
        <icosahedronGeometry args={[0.075, 1]} />
        <meshStandardMaterial roughness={0.85} flatShading />
      </instancedMesh>

      {/* Festoon lights */}
      {[-0.97, 0.97].map((x) => (
        <mesh key={x} position={[x, 0.58, 0.38]} castShadow>
          <cylinderGeometry args={[0.012, 0.016, 1.16, 8]} />
          <meshStandardMaterial color={palette.prussian} roughness={0.5} />
        </mesh>
      ))}
      <instancedMesh ref={bulbs} args={[undefined, undefined, festoon.length]}>
        <sphereGeometry args={[0.028, 10, 8]} />
        <meshBasicMaterial ref={bulbMat} color={palette.ivory} toneMapped={false} />
      </instancedMesh>

      {/* Catering: three-tier cake on a side table */}
      <group position={[0.92, 0, 0.12]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.17, 0.32, 32]} />
          <meshStandardMaterial color={palette.sand} roughness={0.8} />
        </mesh>
        {[0.11, 0.085, 0.06].map((r, i) => (
          <mesh key={r} position={[0, 0.36 + i * 0.075, 0]} castShadow>
            <cylinderGeometry args={[r, r, 0.075, 32]} />
            <meshStandardMaterial color={i === 1 ? tones.coralSoft : palette.ivory} roughness={0.7} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
