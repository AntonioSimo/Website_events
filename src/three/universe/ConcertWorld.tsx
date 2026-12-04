"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import { mixHex, palette, tones } from "@/lib/tokens";
import { createBeamMaterial, createLedMaterial } from "@/three/materials/universeMaterials";

/** B. CONCERTS & FESTIVALS — stage, truss, LED wall, moving beams, speakers, crowd, floating ticket. */
export function ConcertWorld({ ticket, lite }: { ticket: THREE.Texture; lite: boolean }) {
  const store = useUniverse();
  const led = useMemo(() => createLedMaterial(), []);
  const beams = useMemo(() => [createBeamMaterial(palette.coral, 0.4), createBeamMaterial(palette.ivory, 0.5), createBeamMaterial(palette.coral, 0.4)], []);
  const beamRefs = useRef<(THREE.Group | null)[]>([]);
  const crowd = useRef<THREE.InstancedMesh>(null);
  const ticketRef = useRef<THREE.Group>(null);
  const crowdCount = lite ? 18 : 34;
  const crowdSeeds = useMemo(
    () =>
      Array.from({ length: crowdCount }, (_, i) => ({
        x: -0.95 + ((i * 0.618) % 1) * 1.9,
        z: 0.55 + ((i * 0.381) % 1) * 0.55,
        p: i * 1.7,
      })),
    [crowdCount],
  );

  useEffect(() => {
    const c = new THREE.Color();
    crowdSeeds.forEach((_, i) =>
      crowd.current?.setColorAt(i, c.set(i % 3 === 0 ? palette.sand : i % 3 === 1 ? palette.prussian : mixHex(palette.prussian, palette.sand, 0.45))),
    );
    if (crowd.current?.instanceColor) crowd.current.instanceColor.needsUpdate = true;
  }, [crowdSeeds]);

  const d = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const t = store.reduced ? 0 : clock.elapsedTime;
    led.uniforms.uTime.value = t;
    beamRefs.current.forEach((b, i) => {
      if (b) b.rotation.z = Math.sin(t * 0.7 + i * 1.9) * 0.38;
    });
    if (crowd.current) {
      crowdSeeds.forEach((s, i) => {
        const jump = store.reduced || lite ? 0 : Math.max(0, Math.sin(t * 3.2 + s.p)) * 0.035;
        d.position.set(s.x, 0.09 + jump, s.z);
        d.updateMatrix();
        crowd.current!.setMatrixAt(i, d.matrix);
      });
      crowd.current.instanceMatrix.needsUpdate = true;
    }
    if (ticketRef.current) {
      ticketRef.current.position.y = 2.0 + Math.sin(t * 0.9) * 0.08;
      ticketRef.current.rotation.set(-0.15 + Math.sin(t * 0.5) * 0.06, 0.35 + Math.sin(t * 0.4) * 0.2, 0.12);
    }
  });

  const truss = mixHex(palette.sand, palette.prussian, 0.2);
  return (
    <group>
      {/* Stage deck */}
      <mesh position={[0, 0.12, -0.15]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.24, 1.0]} />
        <meshPhysicalMaterial color={palette.prussian} roughness={0.45} clearcoat={0.4} />
      </mesh>
      <mesh position={[0, 0.245, 0.33]}>
        <boxGeometry args={[2.1, 0.012, 0.03]} />
        <meshBasicMaterial color={palette.coral} toneMapped={false} />
      </mesh>
      {/* LED wall */}
      <mesh position={[0, 0.82, -0.6]} material={led}>
        <planeGeometry args={[1.75, 0.95]} />
      </mesh>
      <mesh position={[0, 0.82, -0.63]} castShadow>
        <boxGeometry args={[1.85, 1.05, 0.04]} />
        <meshStandardMaterial color={tones.prussianDeep} roughness={0.6} />
      </mesh>
      {/* Truss */}
      {[-1.02, 1.02].map((x) => (
        <mesh key={x} position={[x, 0.8, -0.15]} castShadow>
          <boxGeometry args={[0.07, 1.6, 0.07]} />
          <meshStandardMaterial color={truss} roughness={0.35} metalness={0.6} wireframe={false} />
        </mesh>
      ))}
      <mesh position={[0, 1.58, -0.15]} castShadow>
        <boxGeometry args={[2.14, 0.08, 0.08]} />
        <meshStandardMaterial color={truss} roughness={0.35} metalness={0.6} />
      </mesh>
      {/* Moving heads + beams */}
      {[-0.62, 0, 0.62].map((x, i) => (
        <group key={x} ref={(el) => void (beamRefs.current[i] = el)} position={[x, 1.52, -0.12]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.06, 0.07, 0.1, 16]} />
            <meshStandardMaterial color={palette.prussian} roughness={0.4} />
          </mesh>
          {!lite && (
            <mesh position={[0, -0.68, 0.12]} rotation-x={0.18} material={beams[i]} renderOrder={3}>
              <coneGeometry args={[0.36, 1.3, 32, 1, true]} />
            </mesh>
          )}
        </group>
      ))}
      {/* Speaker stacks */}
      {[-1.28, 1.28].map((x) => (
        <group key={x} position={[x, 0, 0.05]}>
          {[0, 1].map((k) => (
            <group key={k} position={[0, 0.17 + k * 0.33, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.32, 0.32, 0.3]} />
                <meshStandardMaterial color={tones.prussianDeep} roughness={0.55} />
              </mesh>
              <mesh position={[0, 0, 0.152]}>
                <circleGeometry args={[0.1, 32]} />
                <meshStandardMaterial color={palette.coral} roughness={0.6} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* Crowd */}
      <instancedMesh ref={crowd} args={[undefined, undefined, crowdCount]} castShadow>
        <capsuleGeometry args={[0.045, 0.09, 4, 8]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      {/* Floating ticket — the hero's ticket returns */}
      <group ref={ticketRef} position={[0.15, 2.0, 0.25]}>
        <mesh castShadow>
          <planeGeometry args={[1.25, 1.25 * (392 / 1024)]} />
          <meshStandardMaterial map={ticket} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}
