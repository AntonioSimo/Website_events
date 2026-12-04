"use client";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useState, type RefObject } from "react";
import * as THREE from "three";

import { gsap } from "@/animations/core/motion";
import { HeroProgressContext, type HeroProgress } from "@/animations/hero/heroProgress";
import { useDeviceTier } from "@/hooks/useDeviceTier";
import { mixHex, palette } from "@/lib/tokens";
import { HeroComposition } from "./HeroComposition";

type Props = {
  store: HeroProgress;
  slotRef: RefObject<HTMLElement | null>;
  active: boolean;
  reduced: boolean;
  onReady: () => void;
};

/** Demand-mode helper: redraw only when the story value changes. */
function StoryInvalidator({ store }: { store: HeroProgress }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let last = -1;
    const tick = () => {
      if (store.value !== last) {
        last = store.value;
        invalidate();
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [store, invalidate]);
  return null;
}

/**
 * HERO 3D SCENE (client-only, dynamically imported).
 * Transparent canvas over the ivory page; lighting and a tiny procedural
 * environment (no network HDRs) tuned to the brand palette.
 */
export default function HeroScene({ store, slotRef, active, reduced, onReady }: Props) {
  const quality = useDeviceTier();
  const [dpr, setDpr] = useState(quality.dpr[1]);
  // Low-power devices get the simplified version: no idle motion, and frames
  // are rendered only while a transformation is actually running.
  const lite = quality.tier === "low";
  useEffect(() => {
    store.lite = lite;
  }, [store, lite]);
  const frameloop = !active ? "never" : reduced || lite ? "demand" : "always";

  return (
    <Canvas
      dpr={dpr}
      frameloop={frameloop}
      camera={{ fov: 30, position: [0, 0, 14], near: 0.1, far: 60 }}
      gl={{ antialias: quality.antialias, alpha: true, powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 1.0;
        gl.setClearColor(0x000000, 0);
      }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden
    >
      <HeroProgressContext.Provider value={store}>
        <PerformanceMonitor
          bounds={() => [45, 120]}
          onDecline={() => setDpr((d) => Math.max(quality.dpr[0], +(d - 0.25).toFixed(2)))}
          onIncline={() => setDpr((d) => Math.min(quality.dpr[1], +(d + 0.25).toFixed(2)))}
        />
        {frameloop === "demand" && <StoryInvalidator store={store} />}

        <hemisphereLight args={[palette.ivory, mixHex(palette.sand, palette.prussian, 0.25), 1.15]} />
        <directionalLight position={[-4, 6, 7]} intensity={2.3} color={palette.ivory} />
        <directionalLight position={[6, 1.5, -3]} intensity={1.3} color={palette.coral} />
        <directionalLight position={[2, -4, 5]} intensity={0.35} color={palette.sand} />

        <Environment resolution={64} frames={1}>
          <Lightformer form="rect" intensity={1.6} color={palette.ivory} position={[-3, 3, 5]} scale={[6, 3, 1]} />
          <Lightformer form="rect" intensity={0.9} color={palette.coral} position={[5, 0, -2]} scale={[3, 5, 1]} />
          <Lightformer form="ring" intensity={0.6} color={palette.sand} position={[0, -4, 3]} scale={3} />
        </Environment>

        <HeroComposition slotRef={slotRef} quality={quality} onReady={onReady} />
      </HeroProgressContext.Provider>
    </Canvas>
  );
}
