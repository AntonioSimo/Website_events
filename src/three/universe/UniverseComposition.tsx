"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";

import { useUniverse } from "@/animations/universe/universeStore";
import type { QualitySettings } from "@/hooks/useDeviceTier";
import {
  drawBand,
  drawDashStat,
  drawPassTag,
  drawTicket,
  loadTextureFonts,
  toTexture,
} from "@/three/textures/proceduralTextures";
import { AgencyWorld } from "./AgencyWorld";
import { ClubWorld } from "./ClubWorld";
import { ConcertWorld } from "./ConcertWorld";
import { Core } from "./Core";
import { SECTORS, UNIVERSE_SIZE, sectorPosition } from "./layout";
import { Plinth } from "./Plinth";
import { UniverseDecor } from "./UniverseDecor";
import { WeddingWorld } from "./WeddingWorld";

type Textures = { ticket: THREE.Texture; band: THREE.Texture; tag: THREE.Texture; screen: THREE.Texture };

export const UNIVERSE_TARGET = new THREE.Vector3(0, 0.75, 0);
/** Resting yaw: the seam between weddings and clubs faces the viewer. */
const BASE_YAW = 0.12;
/** The plinth's mass sits below the look-at point: lift it so the sculpture is optically centred in its slot. */
const VISUAL_LIFT = 1.25;

function wrapAngle(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export function UniverseComposition({ slotRef, quality, onReady }: { slotRef: RefObject<HTMLElement | null>; quality: QualitySettings; onReady: () => void }) {
  const store = useUniverse();
  const { gl, camera } = useThree();
  const lite = quality.tier === "low";
  const [tex, setTex] = useState<Textures | null>(null);
  const layout = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const turntable = useRef<THREE.Group>(null);
  const worlds = useRef<(THREE.Group | null)[]>([]);
  const slot = useRef({ cx: 0.5, cy: 0.6, w: 0.9, h: 0.6 });
  const yaw = useRef(BASE_YAW);
  const smooth = useRef({ scroll: 0, px: 0, py: 0 });
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(), centre: new THREE.Vector3() }), []);
  // Label anchors sit a little outside each world so chips spread around the sculpture.
  const anchors = useMemo(() => SECTORS.map((s) => { const [x, y, z] = sectorPosition(s); return new THREE.Vector3(x * 1.32, y + s.labelY, z * 1.32); }), []);

  // Procedural artwork shared with the hero (same ticket and wristband).
  useEffect(() => {
    let alive = true;
    let set: Textures | null = null;
    loadTextureFonts().then((f) => {
      if (!alive) return;
      const a = Math.min(8, gl.capabilities.getMaxAnisotropy());
      const s = quality.textureScale;
      set = {
        ticket: toTexture(drawTicket(Math.round(768 * s), Math.round(294 * s), f), a),
        band: toTexture(drawBand(Math.round(1024 * s), Math.round(108 * s), f), a),
        tag: toTexture(drawPassTag(256, 128, f), a),
        screen: toTexture(drawDashStat(Math.round(512 * s), Math.round(280 * s)), a),
      };
      setTex(set);
    });
    return () => {
      alive = false;
      if (set) Object.values(set).forEach((t) => t.dispose());
    };
  }, [gl, quality.textureScale]);

  useEffect(() => {
    if (!tex) return;
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(onReady)));
    store.invalidate();
    return () => cancelAnimationFrame(id);
  }, [tex, onReady, store]);

  useEffect(() => {
    const measure = () => {
      const el = slotRef.current;
      if (!el) return;
      const c = gl.domElement.getBoundingClientRect();
      const s = el.getBoundingClientRect();
      if (!c.width || !c.height) return;
      slot.current = { cx: (s.left + s.width / 2 - c.left) / c.width, cy: (s.top + s.height / 2 - c.top) / c.height, w: s.width / c.width, h: s.height / c.height };
      store.invalidate();
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (slotRef.current) ro.observe(slotRef.current);
    ro.observe(gl.domElement);
    return () => ro.disconnect();
  }, [gl, slotRef, store]);

  useFrame((state, dt) => {
    const L = layout.current;
    const T = turntable.current;
    if (!L || !T) return;
    const reduced = store.reduced;
    const k = (rate: number) => (reduced ? 1 : 1 - Math.exp(-dt * rate));

    // ── Fit into the DOM slot (camera looks down at UNIVERSE_TARGET) ──
    const vp = state.viewport.getCurrentViewport(camera, UNIVERSE_TARGET);
    const s = slot.current;
    // Narrow slots (portrait) let the orbit ring bleed past the edges so the plinth reads larger.
    const boxW = s.w / s.h < 1.3 ? UNIVERSE_SIZE.w * 0.86 : UNIVERSE_SIZE.w;
    const fit = Math.min((s.w * vp.width) / boxW, (s.h * vp.height) / UNIVERSE_SIZE.h);
    tmp.right.setFromMatrixColumn(camera.matrixWorld, 0);
    tmp.up.setFromMatrixColumn(camera.matrixWorld, 1);
    L.position
      .copy(tmp.right)
      .multiplyScalar((s.cx - 0.5) * vp.width)
      .addScaledVector(tmp.up, -(s.cy - 0.5) * vp.height + VISUAL_LIFT * fit);
    L.scale.setScalar(fit);

    // ── Turntable: slow oscillation, or turn to the sector the user picked ──
    const t = reduced ? 0 : state.clock.elapsedTime;
    const now = performance.now();
    let goal = BASE_YAW + Math.sin(t * 0.11) * 0.34;
    if (store.target >= 0 && now < store.targetUntil) goal = -SECTORS[store.target].theta;
    else if (store.target >= 0) store.target = -1;
    yaw.current += wrapAngle(goal - yaw.current) * k(1.5);
    T.rotation.y = yaw.current;
    // Worlds counter-rotate so each scene keeps facing the viewer (its front) wherever the plinth turns.
    worlds.current.forEach((w) => {
      if (w) w.rotation.y = -(yaw.current - BASE_YAW);
    });

    // ── Scroll accompanies (never drives): gentle elevation + pointer parallax ──
    const sm = smooth.current;
    sm.scroll += ((reduced ? 0.5 : store.scroll) - sm.scroll) * k(4);
    sm.px += (store.pointer.x - sm.px) * k(3);
    sm.py += (store.pointer.y - sm.py) * k(3);
    if (tilt.current) {
      tilt.current.rotation.x = (0.5 - sm.scroll) * 0.16 + sm.py * 0.04;
      tilt.current.rotation.z = sm.px * -0.025;
      tilt.current.position.y = (0.5 - sm.scroll) * -0.35;
    }

    // ── Labels anchored to their worlds (landscape layouts) ──
    if (store.anchored) {
      const w = gl.domElement.clientWidth;
      const h = gl.domElement.clientHeight;
      T.updateWorldMatrix(true, false);
      anchors.forEach((a, i) => {
        const el = store.labels[i];
        if (!el) return;
        tmp.v.copy(a).applyMatrix4(T.matrixWorld);
        const depth = tmp.v.z; // + towards the camera
        tmp.v.project(camera);
        const x = (tmp.v.x * 0.5 + 0.5) * w;
        // Keep chip + leader inside the stage so labels never collide with the headline.
        const top = (s.cy - s.h / 2) * h + 118;
        const y = Math.max(top, (-tmp.v.y * 0.5 + 0.5) * h);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        el.style.opacity = String(Math.min(1, Math.max(0.45, 0.8 + depth * 0.12)));
        el.style.zIndex = String(depth > 0 ? 3 : 2);
      });
    }
  });

  return (
    <group ref={layout}>
      <group ref={tilt}>
        <group ref={turntable}>
          <Plinth />
          <Core />
          {tex &&
            SECTORS.map((sec, i) => {
              const [x, y, z] = sectorPosition(sec);
              // Every world faces the front of the sculpture (+Z): back worlds read as raised stages.
              return (
                <group key={sec.key} position={[x, y, z]} ref={(el) => void (worlds.current[i] = el)}>
                  {sec.key === "weddings" && <WeddingWorld lite={lite} />}
                  {sec.key === "concerts" && <ConcertWorld ticket={tex.ticket} lite={lite} />}
                  {sec.key === "clubs" && <ClubWorld band={tex.band} tag={tex.tag} lite={lite} />}
                  {sec.key === "agencies" && <AgencyWorld screen={tex.screen} lite={lite} />}
                </group>
              );
            })}
        </group>
        <UniverseDecor />
      </group>
    </group>
  );
}

