"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";

import { easeInOutCubic, lerp, segment } from "@/animations/core/math";
import { useHeroProgress } from "@/animations/hero/heroProgress";
import type { QualitySettings } from "@/hooks/useDeviceTier";
import { COMPOSITION_SIZE } from "@/three/choreography/storyboard";
import { BookingCalendar } from "@/three/objects/BookingCalendar";
import { Decor } from "@/three/objects/Decor";
import { EventSheet } from "@/three/objects/EventSheet";
import { EventVenue } from "@/three/objects/EventVenue";
import { ManagementDashboard } from "@/three/objects/ManagementDashboard";
import { createHeroTextures, loadTextureFonts, type HeroTextureSet } from "@/three/textures/proceduralTextures";

type Props = {
  slotRef: RefObject<HTMLElement | null>;
  quality: QualitySettings;
  onReady: () => void;
};

/**
 * Places the whole story inside the DOM "visual slot" (CSS decides where the
 * 3D lives per layout: right column on landscape, below the copy on
 * portrait), and hosts every stage object.
 */
export function HeroComposition({ slotRef, quality, onReady }: Props) {
  const store = useHeroProgress();
  const { gl, camera } = useThree();
  const [textures, setTextures] = useState<HeroTextureSet | null>(null);
  const layout = useRef<THREE.Group>(null);
  const parallax = useRef<THREE.Group>(null);
  const rig = useRef<THREE.Group>(null);
  const slot = useRef({ cx: 0.5, cy: 0.5, w: 0.5, h: 0.8, portrait: false });
  const smoothPointer = useMemo(() => new THREE.Vector2(), []);

  // Build artwork once fonts are ready.
  useEffect(() => {
    let alive = true;
    let set: HeroTextureSet | null = null;
    loadTextureFonts().then((fonts) => {
      if (!alive) return;
      set = createHeroTextures(fonts, quality.textureScale, Math.min(8, gl.capabilities.getMaxAnisotropy()));
      setTextures(set);
    });
    return () => {
      alive = false;
      set?.dispose();
    };
  }, [gl, quality.textureScale]);

  useEffect(() => {
    if (!textures) return;
    // Two frames after mount the first real image is on screen.
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(onReady)));
    return () => cancelAnimationFrame(id);
  }, [textures, onReady]);

  // Measure the slot relative to the canvas (both live in the sticky frame).
  useEffect(() => {
    const measure = () => {
      const el = slotRef.current;
      if (!el) return;
      const c = gl.domElement.getBoundingClientRect();
      const s = el.getBoundingClientRect();
      if (!c.width || !c.height) return;
      slot.current = {
        cx: (s.left + s.width / 2 - c.left) / c.width,
        cy: (s.top + s.height / 2 - c.top) / c.height,
        w: s.width / c.width,
        h: s.height / c.height,
        portrait: c.width / c.height < 1.15,
      };
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (slotRef.current) ro.observe(slotRef.current);
    ro.observe(gl.domElement);
    window.addEventListener("orientationchange", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("orientationchange", measure);
    };
  }, [gl, slotRef]);

  useFrame((state, delta) => {
    const L = layout.current;
    if (!L) return;
    const vp = state.viewport.getCurrentViewport(camera, [0, 0, 0]);
    const s = slot.current;
    const sw = s.w * vp.width;
    const sh = s.h * vp.height;
    // Landscape: let the object be generous (it may overlap the gutter);
    // portrait: fit the slot, allowing a little overlap behind the copy.
    const fit = s.portrait
      ? Math.min(sw / (COMPOSITION_SIZE.w * 1.1), (sh * 1.02) / COMPOSITION_SIZE.h)
      : Math.min((sw * 1.08) / COMPOSITION_SIZE.w, (sh * 1.02) / COMPOSITION_SIZE.h);
    L.scale.setScalar(fit);
    L.position.set((s.cx - 0.5) * vp.width, -(s.cy - 0.5) * vp.height, 0);

    // Subtle pointer parallax (fine pointers only — set by HeroExperience).
    const k = 1 - Math.pow(0.002, delta);
    smoothPointer.lerp(store.pointer as unknown as THREE.Vector2, k);
    if (parallax.current) {
      parallax.current.rotation.y = smoothPointer.x * 0.12;
      parallax.current.rotation.x = -smoothPointer.y * 0.07;
    }

    // The booking → dashboard rig turns to a cinematic three-quarter view.
    if (rig.current) {
      const d = easeInOutCubic(segment(store.value, 5.15, 5.85));
      rig.current.rotation.set(lerp(0, 0.1, d), lerp(0, -0.32, d), 0);
      // Loop return (6→7): the dashboard folds away while the poster re-forms.
      const out = easeInOutCubic(segment(store.value, 6.08, 6.55));
      rig.current.position.set(lerp(0, 0.12, d), lerp(0, 0.1, d) - out * 0.4, 0);
      const s = lerp(1, 0.88, d) * (1 - out);
      rig.current.scale.setScalar(Math.max(s, 1e-4));
      rig.current.visible = s > 0.002;
    }
  });

  return (
    <group ref={layout}>
      <group ref={parallax}>
        {textures && (
          <>
            <EventSheet textures={textures} segments={quality.sheetSegments} />
            <EventVenue />
            <group ref={rig}>
              <BookingCalendar textures={textures} />
              <ManagementDashboard textures={textures} />
            </group>
            <Decor shadow={textures.shadow} />
          </>
        )}
      </group>
    </group>
  );
}
