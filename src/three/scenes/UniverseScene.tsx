"use client";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useState, type RefObject } from "react";
import * as THREE from "three";

import { UniverseContext, type UniverseStore } from "@/animations/universe/universeStore";
import { useDeviceTier } from "@/hooks/useDeviceTier";
import { mixHex, palette } from "@/lib/tokens";
import { UNIVERSE_CAMERA, UniverseComposition } from "@/three/universe/UniverseComposition";

type Props = {
  store: UniverseStore;
  slotRef: RefObject<HTMLElement | null>;
  active: boolean;
  reduced: boolean;
  onReady: () => void;
};

function CameraRig({ store }: { store: UniverseStore }) {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    camera.position.copy(UNIVERSE_CAMERA.position);
    camera.lookAt(UNIVERSE_CAMERA.target);
    camera.updateMatrixWorld();
    store.invalidate = () => invalidate();
    return () => {
      store.invalidate = () => {};
    };
  }, [camera, invalidate, store]);
  return null;
}

/**
 * SECTION 02 — THE EVENT UNIVERSE (client-only, lazy).
 * Warm golden-hour key light, coral rim, sand bounce; real-time soft shadows
 * on capable devices, a soft contact shadow everywhere.
 */
export default function UniverseScene({ store, slotRef, active, reduced, onReady }: Props) {
  const quality = useDeviceTier();
  const [dpr, setDpr] = useState(quality.dpr[1]);
  const shadows = quality.tier !== "low";
  const mapSize = quality.tier === "high" ? 2048 : 1024;
  useEffect(() => {
    store.lite = quality.tier === "low";
    store.reduced = reduced;
    store.invalidate();
  }, [store, quality.tier, reduced]);
  const frameloop = !active ? "never" : reduced ? "demand" : "always";

  return (
    <Canvas
      dpr={dpr}
      frameloop={frameloop}
      shadows={shadows ? "percentage" : false}
      camera={{ fov: UNIVERSE_CAMERA.fov, position: UNIVERSE_CAMERA.position.toArray(), near: 1, far: 80 }}
      gl={{ antialias: quality.antialias, alpha: true, powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 1.02;
        gl.setClearColor(0x000000, 0);
      }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden
    >
      <UniverseContext.Provider value={store}>
        <CameraRig store={store} />
        <PerformanceMonitor
          bounds={() => [45, 120]}
          onDecline={() => setDpr((d) => Math.max(quality.dpr[0], +(d - 0.25).toFixed(2)))}
          onIncline={() => setDpr((d) => Math.min(quality.dpr[1], +(d + 0.25).toFixed(2)))}
        />
        <hemisphereLight args={[palette.ivory, mixHex(palette.sand, palette.coral, 0.3), 0.85]} />
        <directionalLight
          position={[-7, 11, 9]}
          intensity={3.0}
          color={mixHex(palette.ivory, palette.coral, 0.12)}
          castShadow={shadows}
          shadow-mapSize={[mapSize, mapSize]}
          shadow-radius={6}
          shadow-bias={-0.0005}
          shadow-normalBias={0.03}
          shadow-camera-left={-11}
          shadow-camera-right={11}
          shadow-camera-top={8}
          shadow-camera-bottom={-8}
          shadow-camera-near={1}
          shadow-camera-far={45}
        />
        <directionalLight position={[8, 3, -6]} intensity={1.3} color={palette.coral} />
        <directionalLight position={[3, -2, 8]} intensity={0.45} color={palette.sand} />
        <Environment resolution={64} frames={1}>
          <Lightformer form="rect" intensity={1.7} color={palette.ivory} position={[-4, 5, 6]} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={0.9} color={palette.coral} position={[6, 1, -3]} scale={[3, 5, 1]} />
          <Lightformer form="ring" intensity={0.6} color={palette.sand} position={[0, -4, 3]} scale={3} />
        </Environment>
        <UniverseComposition slotRef={slotRef} quality={quality} onReady={onReady} />
      </UniverseContext.Provider>
    </Canvas>
  );
}
