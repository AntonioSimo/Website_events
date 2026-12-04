"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import { mixHex, palette } from "@/lib/tokens";
import { createFlowMaterial } from "@/three/materials/universeMaterials";
import { SECTORS, sectorPosition } from "./layout";

const CORE_TOP = 2.35;
const FEED = new THREE.Vector3(0, 1.35, 0);

/**
 * THE PLATFORM — a prussian tower at the centre of the universe, crowned by
 * the coral "dot" of the wordmark. Light flows from it to every world.
 */
export function Core() {
  const store = useUniverse();
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const dot = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);

  const flows = useMemo(
    () =>
      SECTORS.map((s) => {
        const [x, y, z] = sectorPosition(s);
        const end = new THREE.Vector3(x * 0.82, y + 0.55, z * 0.82);
        const mid = FEED.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.75, 0));
        const curve = new THREE.QuadraticBezierCurve3(FEED.clone(), mid, end);
        return { geo: new THREE.TubeGeometry(curve, 64, 0.032, 10, false), mat: createFlowMaterial(), end };
      }),
    [],
  );

  useFrame(({ clock }) => {
    const t = store.reduced ? 0 : clock.elapsedTime;
    rings.current.forEach((r, i) => {
      if (!r) return;
      r.rotation.z = t * (0.25 + i * 0.1) * (i % 2 ? -1 : 1);
      r.position.y = 0.75 + i * 0.55 + Math.sin(t * 0.8 + i) * 0.03;
    });
    if (dot.current) {
      dot.current.position.y = CORE_TOP + 0.35 + Math.sin(t * 1.1) * 0.06;
      dot.current.scale.setScalar(1 + Math.sin(t * 2.2) * 0.03);
    }
    if (halo.current) halo.current.rotation.z = -t * 0.15;
    flows.forEach((f, i) => {
      f.mat.uniforms.uTime.value = t;
      const target = store.focus === i ? 1 : 0;
      f.mat.uniforms.uBoost.value += (target - f.mat.uniforms.uBoost.value) * 0.12;
    });
  });

  return (
    <group>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.72, 0.5, 64]} />
        <meshPhysicalMaterial color={palette.prussian} roughness={0.35} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, 0.5 + (CORE_TOP - 0.5) / 2, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.38, CORE_TOP - 0.5, 48]} />
        <meshPhysicalMaterial color={mixHex(palette.ivory, palette.sand, 0.25)} roughness={0.25} clearcoat={0.9} clearcoatRoughness={0.2} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => void (rings.current[i] = el)} rotation-x={Math.PI / 2} castShadow>
          <torusGeometry args={[0.48 + i * 0.04, 0.028, 12, 72]} />
          <meshStandardMaterial color={i === 1 ? palette.coral : palette.prussian} roughness={0.35} metalness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, CORE_TOP, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.3, 0.12, 48]} />
        <meshPhysicalMaterial color={palette.prussian} roughness={0.3} clearcoat={0.6} />
      </mesh>
      <mesh ref={dot} position={[0, CORE_TOP + 0.35, 0]} castShadow>
        <sphereGeometry args={[0.26, 48, 32]} />
        <meshPhysicalMaterial color={palette.coral} roughness={0.35} clearcoat={0.5} emissive={palette.coral} emissiveIntensity={0.18} />
      </mesh>
      <mesh ref={halo} position={[0, CORE_TOP + 0.35, 0]} rotation-x={Math.PI / 2.4}>
        <torusGeometry args={[0.52, 0.008, 6, 96]} />
        <meshStandardMaterial color={palette.sand} roughness={0.4} metalness={0.5} />
      </mesh>
      {flows.map((f, i) => (
        <group key={i}>
          <mesh geometry={f.geo} material={f.mat} renderOrder={2} />
          <mesh position={f.end}>
            <sphereGeometry args={[0.05, 16, 12]} />
            <meshBasicMaterial color={palette.coral} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
