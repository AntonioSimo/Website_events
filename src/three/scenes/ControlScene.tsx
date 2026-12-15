"use client";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useState, type RefObject } from "react";
import * as THREE from "three";

import { ControlContext, type ControlStore } from "@/animations/control/controlStore";
import { useDeviceTier } from "@/hooks/useDeviceTier";
import { palette } from "@/lib/tokens";
import { CONTROL_CAMERA, ControlComposition } from "@/three/control/ControlComposition";

type Props = {
  store: ControlStore;
  slotRef: RefObject<HTMLElement | null>;
  words: { from: string; to: string };
  active: boolean;
  reduced: boolean;
  onReady: () => void;
};

function CameraRig({ store }: { store: ControlStore }) {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    camera.position.copy(CONTROL_CAMERA.position);
    camera.lookAt(CONTROL_CAMERA.target);
    camera.updateMatrixWorld();
    store.invalidate = () => invalidate();
    return () => {
      store.invalidate = () => {};
    };
  }, [camera, invalidate, store]);
  return null;
}

/**
 * SECTION 03 — FROM CHAOS TO CONTROL (client-only, lazy).
 * Transparent canvas over the ivory page; the lighting itself moves from
 * dramatic (cold key, strong coral rim) to bright as control takes over.
 */
export default function ControlScene({ store, slotRef, words, active, reduced, onReady }: Props) {
  const quality = useDeviceTier();
  const [dpr, setDpr] = useState(quality.dpr[1]);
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
      shadows={quality.tier !== "low" ? "percentage" : false}
      camera={{ fov: CONTROL_CAMERA.fov, position: CONTROL_CAMERA.position.toArray(), near: 1, far: 80 }}
      gl={{ antialias: quality.antialias, alpha: true, powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.setClearColor(0x000000, 0);
      }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden
    >
      <ControlContext.Provider value={store}>
        <CameraRig store={store} />
        <PerformanceMonitor
          bounds={() => [45, 120]}
          onDecline={() => setDpr((d) => Math.max(quality.dpr[0], +(d - 0.25).toFixed(2)))}
          onIncline={() => setDpr((d) => Math.min(quality.dpr[1], +(d + 0.25).toFixed(2)))}
        />
        <Environment resolution={64} frames={1}>
          <Lightformer form="rect" intensity={1.5} color={palette.ivory} position={[4, 5, 6]} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={1.1} color={palette.coral} position={[-6, 1, -3]} scale={[3, 5, 1]} />
          <Lightformer form="ring" intensity={0.5} color={palette.sand} position={[0, -4, 3]} scale={3} />
        </Environment>
        <ControlComposition slotRef={slotRef} quality={quality} words={words} onReady={onReady} />
      </ControlContext.Provider>
    </Canvas>
  );
}
