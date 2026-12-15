"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import type { QualitySettings } from "@/hooks/useDeviceTier";
import { AgencyWorld } from "./AgencyWorld";
import { ClubWorld } from "./ClubWorld";
import { ConcertWorld } from "./ConcertWorld";
import { createKit, KitContext } from "./kit";
import { LAYOUTS, SECTOR_KEYS, layoutFor, type LayoutKey } from "./layout";
import { UniverseDecor } from "./UniverseDecor";
import { WeddingWorld } from "./WeddingWorld";

export const UNIVERSE_CAMERA = { position: new THREE.Vector3(0, 4.4, 22), target: new THREE.Vector3(0, 1.0, 0), fov: 24 } as const;

const WORLDS = { weddings: WeddingWorld, concerts: ConcertWorld, clubs: ClubWorld, agencies: AgencyWorld } as const;

export function UniverseComposition({ slotRef, quality, onReady }: { slotRef: RefObject<HTMLElement | null>; quality: QualitySettings; onReady: () => void }) {
  const store = useUniverse();
  const { gl, camera } = useThree();
  const lite = quality.tier === "low";
  const kit = useMemo(() => createKit(quality.textureScale, Math.min(8, gl.capabilities.getMaxAnisotropy()), lite), [gl, quality.textureScale, lite]);
  useEffect(() => () => kit.dispose(), [kit]);

  const [layoutKey, setLayoutKey] = useState<LayoutKey>("wide");
  const layout = LAYOUTS[layoutKey];
  const fitRef = useRef<THREE.Group>(null);
  const driftRef = useRef<THREE.Group>(null);
  const contentRef = useRef<THREE.Group>(null);
  /** Projected footprint of the composition at scale 1 (NDC), refreshed when the layout or slot changes. */
  const footprint = useRef<{ w: number; h: number; cx: number; cy: number; centre: THREE.Vector3 } | null>(null);
  const worlds = useRef<(THREE.Group | null)[]>([]);
  const slot = useRef({ cx: 0.5, cy: 0.6, w: 1, h: 0.6 });
  const anim = useRef({ scroll: 0.5, px: 0, py: 0, focus: 0, lift: [0, 0, 0, 0] });
  const tmp = useMemo(() => ({ right: new THREE.Vector3(), up: new THREE.Vector3(), v: new THREE.Vector3(), box: new THREE.Box3() }), []);

  // Signal readiness once the first frames with the full scene have been drawn.
  useEffect(() => {
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(onReady)));
    store.invalidate();
    return () => cancelAnimationFrame(id);
  }, [kit, onReady, store]);

  // Measure the DOM slot → fit box + choose the layout variant by its aspect ratio.
  useEffect(() => {
    const measure = () => {
      const el = slotRef.current;
      if (!el) return;
      const c = gl.domElement.getBoundingClientRect();
      const s = el.getBoundingClientRect();
      if (!c.width || !c.height || !s.width || !s.height) return;
      slot.current = { cx: (s.left + s.width / 2 - c.left) / c.width, cy: (s.top + s.height / 2 - c.top) / c.height, w: s.width / c.width, h: s.height / c.height };
      setLayoutKey(layoutFor(s.width / s.height));
      footprint.current = null;
      store.invalidate();
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (slotRef.current) ro.observe(slotRef.current);
    ro.observe(gl.domElement);
    return () => ro.disconnect();
  }, [gl, slotRef, store]);

  // A new layout needs a new footprint.
  useEffect(() => {
    footprint.current = null;
    store.invalidate();
  }, [layoutKey, store]);

  /**
   * Measure the real bounds of the composition (worlds, plinth, ribbon —
   * not the free-floating spheres/rings, which may drift past the slot as in
   * the reference) and project them, so the installation fills its DOM slot.
   */
  const measureFootprint = (F: THREE.Group, D: THREE.Group, C: THREE.Group) => {
    F.position.copy(UNIVERSE_CAMERA.target);
    F.scale.setScalar(1);
    D.rotation.set(0, 0, 0);
    C.position.set(0, 0, 0);
    F.updateMatrixWorld(true);
    const parts: THREE.Box3[] = [];
    C.traverse((o) => {
      if (o.userData.noFit) return;
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      let p: THREE.Object3D | null = o.parent;
      while (p && p !== C) {
        if (p.userData.noFit) return;
        p = p.parent;
      }
      let local: THREE.Box3;
      if ((mesh as THREE.InstancedMesh).isInstancedMesh) {
        const im = mesh as THREE.InstancedMesh;
        im.computeBoundingBox();
        local = im.boundingBox!;
      } else {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        local = mesh.geometry.boundingBox!;
      }
      parts.push(local.clone().applyMatrix4(mesh.matrixWorld));
    });
    if (!parts.length) return null;
    const box = tmp.box.makeEmpty();
    parts.forEach((b) => box.union(b));
    const centre = box.getCenter(new THREE.Vector3()).sub(UNIVERSE_CAMERA.target);
    C.position.copy(centre).negate();
    // Project every part's corners (tighter than one deep box) → NDC footprint.
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const b of parts) {
      for (let i = 0; i < 8; i++) {
        tmp.v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(centre).project(camera);
        minX = Math.min(minX, tmp.v.x);
        maxX = Math.max(maxX, tmp.v.x);
        minY = Math.min(minY, tmp.v.y);
        maxY = Math.max(maxY, tmp.v.y);
      }
    }
    return { w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, centre };
  };

  useFrame((state, dt) => {
    const F = fitRef.current;
    const D = driftRef.current;
    const C = contentRef.current;
    if (!F || !D || !C) return;
    if (!footprint.current) {
      footprint.current = measureFootprint(F, D, C);
      if (!footprint.current) return;
    }
    const fp = footprint.current;
    const reduced = store.reduced;
    const k = (rate: number) => (reduced ? 1 : 1 - Math.exp(-dt * rate));
    const t = reduced ? 0 : state.clock.elapsedTime;
    const a = anim.current;

    // ── Focus (legend click): glide towards one world for a few seconds ──
    const now = performance.now();
    if (store.target >= 0 && now >= store.targetUntil) store.target = -1;
    a.focus += ((store.target >= 0 ? 1 : 0) - a.focus) * k(2.2);
    const focusWorld = store.target >= 0 ? layout.worlds[SECTOR_KEYS[store.target]] : null;

    // ── Fit the measured footprint into the DOM slot (NDC maths, perspective ≈ linear) ──
    const vp = state.viewport.getCurrentViewport(camera, UNIVERSE_CAMERA.target);
    const s = slot.current;
    const fit = Math.min((s.w * 2) / fp.w, (s.h * 2) / fp.h) * 0.97;
    const zoom = 1 + a.focus * 0.07;
    const ndcX = s.cx * 2 - 1 - fp.cx * fit;
    const ndcY = 1 - s.cy * 2 - fp.cy * fit;
    tmp.right.setFromMatrixColumn(camera.matrixWorld, 0);
    tmp.up.setFromMatrixColumn(camera.matrixWorld, 1);
    F.position
      .copy(UNIVERSE_CAMERA.target)
      .addScaledVector(tmp.right, (ndcX * vp.width) / 2)
      .addScaledVector(tmp.up, (ndcY * vp.height) / 2);
    if (focusWorld) {
      F.userData.fx = (focusWorld[0] - fp.centre.x) * fit * zoom;
      F.userData.fy = (focusWorld[1] + 0.8 - fp.centre.y) * fit * zoom;
    }
    // A gentle glide (mostly horizontal) so the installation never covers the copy or the index.
    F.position.addScaledVector(tmp.right, -(F.userData.fx ?? 0) * a.focus * (layoutKey === "wide" ? 0.22 : 0.12));
    F.position.addScaledVector(tmp.up, -(F.userData.fy ?? 0) * a.focus * 0.06);
    F.scale.setScalar(fit * zoom);

    // ── Cinematic drift + pointer parallax; scroll adds a breath of tilt ──
    a.scroll += ((reduced ? 0.5 : store.scroll) - a.scroll) * k(4);
    a.px += (store.pointer.x - a.px) * k(2.5);
    a.py += (store.pointer.y - a.py) * k(2.5);
    D.rotation.y = Math.sin(t * 0.09) * 0.07 + a.px * 0.05;
    D.rotation.x = Math.sin(t * 0.07) * 0.012 + a.py * 0.02 + (a.scroll - 0.5) * 0.08;

    // ── Worlds float gently; the focused one rises a little ──
    worlds.current.forEach((w, i) => {
      if (!w) return;
      const base = layout.worlds[SECTOR_KEYS[i]];
      a.lift[i] += ((store.focus === i ? 1 : 0) - a.lift[i]) * k(5);
      w.position.set(base[0], base[1] + Math.sin(t * 0.5 + i * 1.4) * 0.04 + a.lift[i] * 0.12, base[2]);
    });
  });

  return (
    <KitContext.Provider value={kit}>
      <group ref={fitRef}>
        <group ref={driftRef}>
          <group ref={contentRef}>
            {SECTOR_KEYS.map((key, i) => {
              const World = WORLDS[key];
              return (
                <group key={key} ref={(el) => void (worlds.current[i] = el)} position={layout.worlds[key]} scale={layout.worldScale}>
                  <World index={i} />
                </group>
              );
            })}
            <UniverseDecor key={layoutKey} layout={layout} />
          </group>
        </group>
      </group>
    </KitContext.Provider>
  );
}
