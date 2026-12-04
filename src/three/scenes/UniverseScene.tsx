"use client";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useState, type RefObject } from "react";
import * as THREE from "three";

import { UniverseContext, type UniverseStore } from "@/animations/universe/universeStore";
import { useDeviceTier } from "@/hooks/useDeviceTier";
import { mixHex, palette } from "@/lib/tokens";
import { UNIVERSE_TARGET, UniverseComposition } from "@/three/universe/UniverseComposition";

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
    camera.position.set(0, 4.3, 12.6);
    camera.lookAt(UNIVERSE_TARGET);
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
 * Real-time shadows on capable desktops; fake floating shadow elsewhere.
 */
export default function UniverseScene({ store, slotRef, active, reduced, onReady }: Props) {
  const quality = useDeviceTier();
  const [dpr, setDpr] = useState(quality.dpr[1]);
  const shadows = quality.tier === "high";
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
      shadows={shadows ? "soft" : false}
      camera={{ fov: 30, position: [0, 4.3, 12.6], near: 0.1, far: 80 }}
      gl={{ antialias: quality.antialias, alpha: true, powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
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
        <hemisphereLight args={[palette.ivory, mixHex(palette.sand, palette.prussian, 0.3), 1.1]} />
        <directionalLight
          position={[-5, 9, 6]}
          intensity={2.4}
          color={palette.ivory}
          castShadow={shadows}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
          shadow-camera-near={1}
          shadow-camera-far={30}
        />
        <directionalLight position={[7, 2, -4]} intensity={1.2} color={palette.coral} />
        <directionalLight position={[2, -3, 6]} intensity={0.35} color={palette.sand} />
        <Environment resolution={64} frames={1}>
          <Lightformer form="rect" intensity={1.6} color={palette.ivory} position={[-3, 4, 5]} scale={[6, 3, 1]} />
          <Lightformer form="rect" intensity={0.9} color={palette.coral} position={[5, 1, -3]} scale={[3, 5, 1]} />
          <Lightformer form="ring" intensity={0.6} color={palette.sand} position={[0, -4, 3]} scale={3} />
        </Environment>
        <UniverseComposition slotRef={slotRef} quality={quality} onReady={onReady} />
      </UniverseContext.Provider>
    </Canvas>
  );
}
