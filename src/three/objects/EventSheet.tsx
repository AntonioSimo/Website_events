"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { sampleKeyframes } from "@/animations/core/keyframes";
import { easeOutBack, lerp, segment, smoothstep } from "@/animations/core/math";
import { useHeroProgress } from "@/animations/hero/heroProgress";
import { mixHex, palette, tones } from "@/lib/tokens";
import { SHEET_BASE, SHEET_KEYS, type SheetState } from "@/three/choreography/storyboard";
import { createSheetMaterial } from "@/three/materials/createSheetMaterial";
import type { HeroTextureSet } from "@/three/textures/proceduralTextures";

type Props = { textures: HeroTextureSet; segments: [number, number] };

const BACKS = [tones.paper, tones.paper, mixHex(palette.coral, tones.prussianDeep, 0.3), palette.sand, palette.sand, palette.sand].map(
  (c) => new THREE.Color(c),
);
const SHELL_HEADPHONE = new THREE.Color(palette.prussian);
const SHELL_URN = new THREE.Color(palette.sand);

/**
 * STAGES 01–04 (+ arch in 05, ring in 06): one continuous physical object.
 * Children that belong to specific moments (wristband tag, ear cups → urns)
 * are attached to the sheet so they inherit its motion exactly.
 */
export function EventSheet({ textures, segments }: Props) {
  const store = useHeroProgress();
  const group = useRef<THREE.Group>(null);
  const tag = useRef<THREE.Group>(null);
  const cups = useRef<(THREE.Group | null)[]>([]);
  const cushions = useRef<(THREE.Mesh | null)[]>([]);
  const blooms = useRef<(THREE.Group | null)[]>([]);
  const st = useMemo<SheetState>(() => ({ ...SHEET_BASE }), []);

  const { material, uniforms } = useMemo(
    () =>
      createSheetMaterial(
        [textures.poster, textures.ticket, textures.band, textures.leather, textures.floral, textures.metal],
        palette.coral,
      ),
    [textures],
  );
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, segments[0], segments[1]), [segments]);

  const shellMat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: palette.prussian, roughness: 0.42, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.5 }),
    [],
  );
  const cushionMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: palette.coral, roughness: 0.92 }),
    [],
  );
  const capMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: palette.sand, roughness: 0.35, metalness: 0.6 }),
    [],
  );
  const bloomMats = useMemo(
    () => [palette.ivory, palette.coral, tones.coralSoft, palette.ivory].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })),
    [],
  );

  useEffect(
    () => () => {
      material.dispose();
      geometry.dispose();
      shellMat.dispose();
      cushionMat.dispose();
      capMat.dispose();
      bloomMats.forEach((m) => m.dispose());
    },
    [material, geometry, shellMat, cushionMat, capMat, bloomMats],
  );

  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    const p = store.value;
    const t = store.reduced || store.lite ? 0 : clock.elapsedTime;
    sampleKeyframes(SHEET_KEYS, p, st);

    uniforms.uSize.value.set(st.w, st.h);
    uniforms.uFold.value = st.fold;
    uniforms.uVf.value = st.vf;
    uniforms.uWave.value = st.wave;
    uniforms.uCurl.value = st.curl;
    uniforms.uWrap.value = st.wrap;
    uniforms.uTex.value = st.tex;
    uniforms.uTime.value = t;
    const ti = Math.min(4, Math.floor(st.tex + 1e-4));
    uniforms.uBack.value.copy(BACKS[ti]).lerp(BACKS[ti + 1], st.tex - ti);
    material.roughness = st.rough;
    material.metalness = st.metal;

    const idle = store.reduced || store.lite ? 0 : st.idle;
    g.position.set(st.x, st.y + Math.sin(t * 0.8) * 0.05 * idle, st.z);
    g.rotation.set(st.rx + Math.sin(t * 0.5) * 0.02 * idle, st.ry + Math.sin(t * 0.35) * 0.03 * idle, st.rz);
    g.scale.setScalar(Math.max(st.s, 1e-4));
    g.visible = st.s > 0.002;

    // Wristband tag (03)
    const tagIn = segment(p, 1.62, 1.88);
    const tagOut = segment(p, 2.12, 2.36);
    const tagS = tagIn > 0 && tagOut < 1 ? easeOutBack(tagIn) * (1 - smoothstep(0, 1, tagOut)) : 0;
    if (tag.current) {
      tag.current.visible = tagS > 0.002;
      tag.current.scale.setScalar(Math.max(tagS, 1e-4));
    }

    // Ear cups (04) → planters at the arch feet (05)
    const R = st.wrap > 0.01 ? st.w / st.wrap : 1e3;
    const cupIn = smoothstep(2.5, 2.86, p);
    const toUrn = smoothstep(3.15, 3.6, p);
    const cupOut = smoothstep(4.12, 4.4, p);
    const cupS = cupIn * (1 - cupOut);
    const end = st.wrap / 2;
    for (let i = 0; i < 2; i++) {
      const c = cups.current[i];
      if (!c) continue;
      const side = i === 0 ? -1 : 1;
      const th = side * (end + lerp(0.1, 0, toUrn));
      c.visible = cupS > 0.002;
      c.position.set(R * Math.sin(th), 0, R * Math.cos(th) - R - toUrn * 0.32);
      c.rotation.set(0, th * (1 - toUrn), 0);
      const sxy = lerp(1, 0.78, toUrn);
      const sz = lerp(1, 2.3, toUrn);
      c.scale.set(Math.max(cupS * sxy, 1e-4), Math.max(cupS * sxy, 1e-4), Math.max(cupS * sz, 1e-4));
      const cu = cushions.current[i];
      if (cu) cu.scale.setScalar(Math.max(1 - toUrn, 1e-4));
      const b = blooms.current[i];
      if (b) {
        const bs = smoothstep(3.4, 3.75, p);
        b.visible = bs > 0.002;
        // Counter the cup's vertical stretch so blooms stay round.
        b.scale.set(Math.max(bs, 1e-4), Math.max(bs, 1e-4), Math.max((bs * sxy) / sz, 1e-4));
      }
    }
    shellMat.color.copy(SHELL_HEADPHONE).lerp(SHELL_URN, toUrn);
    shellMat.clearcoat = lerp(0.35, 0.05, toUrn);
  });

  return (
    <group ref={group} rotation-order="YXZ">
      <mesh geometry={geometry} material={material} frustumCulled={false} />

      {/* 03 — wristband tag */}
      <group ref={tag} position={[0, 0, 0.035]} visible={false}>
        <mesh>
          <boxGeometry args={[0.6, 0.3, 0.05]} />
          <meshStandardMaterial color={palette.prussian} roughness={0.35} metalness={0.15} />
        </mesh>
        <mesh position={[0, 0, 0.026]}>
          <planeGeometry args={[0.6, 0.3]} />
          <meshStandardMaterial map={textures.passTag} roughness={0.4} />
        </mesh>
      </group>

      {/* 04 — ear cups (become planters in 05). Local +Z points away from the head. */}
      {[0, 1].map((i) => (
        <group key={i} ref={(el) => void (cups.current[i] = el)} visible={false}>
          <mesh material={shellMat} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.4, 0.43, 0.26, 48, 1]} />
          </mesh>
          <mesh material={capMat} position={[0, 0, 0.135]}>
            <circleGeometry args={[0.3, 48]} />
          </mesh>
          <mesh ref={(el) => void (cushions.current[i] = el)} material={cushionMat} position={[0, 0, -0.14]}>
            <torusGeometry args={[0.28, 0.1, 18, 48]} />
          </mesh>
          <group ref={(el) => void (blooms.current[i] = el)} position={[0, 0, 0.2]} visible={false}>
            {Array.from({ length: 7 }).map((_, k) => {
              const a = (k / 7) * Math.PI * 2;
              return (
                <mesh key={k} material={bloomMats[k % bloomMats.length]} position={[Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.05 + (k % 3) * 0.04]}>
                  <sphereGeometry args={[0.12, 16, 12]} />
                </mesh>
              );
            })}
          </group>
        </group>
      ))}
    </group>
  );
}
