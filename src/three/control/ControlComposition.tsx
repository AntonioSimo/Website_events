"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";

import { useControl } from "@/animations/control/controlStore";
import type { QualitySettings } from "@/hooks/useDeviceTier";
import { mixHex, palette } from "@/lib/tokens";
import { ChaosWorld } from "./ChaosWorld";
import { ControlWorld } from "./ControlWorld";
import { Debris } from "./Debris";
import { ControlKitContext, createControlKit } from "./kit";
import { CONTROL_LAYOUTS, controlLayoutFor, type ControlLayoutKey } from "./layout";
import { Typography } from "./Typography";

export const CONTROL_CAMERA = { position: new THREE.Vector3(0, 2.2, 19), target: new THREE.Vector3(0, 1.2, 0), fov: 26 } as const;

const MAX_WIDTHS: Record<ControlLayoutKey, [number, number]> = { split: [6.0, 7.7], stack: [5.2, 6.4] };

export function ControlComposition({
  slotRef,
  quality,
  words,
  onReady,
}: {
  slotRef: RefObject<HTMLElement | null>;
  quality: QualitySettings;
  words: { from: string; to: string };
  onReady: () => void;
}) {
  const store = useControl();
  const { gl, camera } = useThree();
  const lite = quality.tier === "low";
  const kit = useMemo(() => createControlKit(quality.textureScale, Math.min(8, gl.capabilities.getMaxAnisotropy()), lite), [gl, quality.textureScale, lite]);
  useEffect(() => () => kit.dispose(), [kit]);

  const [layoutKey, setLayoutKey] = useState<ControlLayoutKey>("split");
  const layout = CONTROL_LAYOUTS[layoutKey];
  const fitRef = useRef<THREE.Group>(null);
  const driftRef = useRef<THREE.Group>(null);
  const keyLight = useRef<THREE.DirectionalLight>(null);
  const rimLight = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const slot = useRef({ cx: 0.5, cy: 0.6, w: 1, h: 0.6 });
  const smooth = useRef({ px: 0, py: 0 });
  const tmp = useMemo(() => ({ right: new THREE.Vector3(), up: new THREE.Vector3() }), []);

  useEffect(() => {
    const measure = () => {
      const el = slotRef.current;
      if (!el) return;
      const c = gl.domElement.getBoundingClientRect();
      const s = el.getBoundingClientRect();
      if (!c.width || !c.height || !s.width || !s.height) return;
      slot.current = { cx: (s.left + s.width / 2 - c.left) / c.width, cy: (s.top + s.height / 2 - c.top) / c.height, w: s.width / c.width, h: s.height / c.height };
      setLayoutKey(controlLayoutFor(s.width / s.height));
      store.invalidate();
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (slotRef.current) ro.observe(slotRef.current);
    ro.observe(gl.domElement);
    return () => ro.disconnect();
  }, [gl, slotRef, store]);

  const onBuilt = useCallback(() => {
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(onReady)));
    store.invalidate();
    return () => cancelAnimationFrame(id);
  }, [onReady, store]);

  const dark = useMemo(() => new THREE.Color(mixHex(palette.ivory, palette.prussian, 0.22)), []);
  const bright = useMemo(() => new THREE.Color(palette.ivory), []);

  useFrame((state, dt) => {
    const F = fitRef.current;
    const D = driftRef.current;
    if (!F || !D) return;
    const reduced = store.reduced;
    const t = reduced ? 0 : state.clock.elapsedTime;

    // ── Fit the layout box into the DOM stage ──
    const vp = state.viewport.getCurrentViewport(camera, CONTROL_CAMERA.target);
    const s = slot.current;
    const box = layout.box;
    const fit = Math.min((s.w * vp.width) / box.w, (s.h * vp.height) / box.h);
    tmp.right.setFromMatrixColumn(camera.matrixWorld, 0);
    tmp.up.setFromMatrixColumn(camera.matrixWorld, 1);
    F.position
      .copy(CONTROL_CAMERA.target)
      .addScaledVector(tmp.right, (s.cx - 0.5) * vp.width)
      .addScaledVector(tmp.up, -(s.cy - 0.5) * vp.height);
    F.scale.setScalar(fit);

    // ── Slow cinematic drift + pointer parallax ──
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.5);
    const sm = smooth.current;
    sm.px += (store.pointer.x - sm.px) * k;
    sm.py += (store.pointer.y - sm.py) * k;
    D.rotation.y = Math.sin(t * 0.08) * 0.05 + sm.px * 0.045;
    D.rotation.x = Math.sin(t * 0.06) * 0.012 + sm.py * 0.02;

    // ── Light follows the story: dramatic and cold → bright and warm ──
    const env = store.env;
    if (keyLight.current) {
      keyLight.current.intensity = 1.9 + env * 1.4;
      keyLight.current.color.copy(dark).lerp(bright, env);
    }
    if (rimLight.current) rimLight.current.intensity = 2.0 - env * 0.7;
    if (hemi.current) hemi.current.intensity = 0.85 + env * 0.35;
  });

  return (
    <ControlKitContext.Provider value={kit}>
      <hemisphereLight ref={hemi} args={[palette.ivory, mixHex(palette.prussian, palette.sand, 0.4), 0.6]} />
      <directionalLight
        ref={keyLight}
        position={[6, 9, 9]}
        intensity={1.2}
        castShadow={quality.tier !== "low"}
        shadow-mapSize={[quality.tier === "high" ? 2048 : 1024, quality.tier === "high" ? 2048 : 1024]}
        shadow-radius={5}
        shadow-bias={-0.0015}
        shadow-normalBias={0.06}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={9}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={40}
      />
      <directionalLight ref={rimLight} position={[-9, 3, -5]} intensity={2.2} color={palette.coral} />
      <directionalLight position={[-3, -2, 8]} intensity={0.35} color={palette.sand} />
      <group ref={fitRef}>
        <group ref={driftRef}>
          <group position={[-layout.box.cx, -layout.box.cy, 0]}>
            <group position={layout.darkWorld.pos} scale={layout.darkWorld.scale}>
              <ChaosWorld />
            </group>
            <group position={layout.brightWorld.pos} scale={layout.brightWorld.scale}>
              <ControlWorld />
            </group>
            <Typography words={words} layout={layout} shardsPerLetter={lite ? 22 : 40} maxWidths={MAX_WIDTHS[layoutKey]} onBuilt={onBuilt} />
            <Debris layout={layout} count={lite ? 90 : 240} still={0.8} />
            {/* Floor: soft ivory, fading into the page */}
            <mesh position={[0, -0.82, 1]} rotation-x={-Math.PI / 2} material={kit.mat.floor} renderOrder={-3}>
              <planeGeometry args={[layoutKey === "split" ? 26 : 14, layoutKey === "split" ? 10 : 8]} />
            </mesh>
          </group>
        </group>
      </group>
    </ControlKitContext.Provider>
  );
}
