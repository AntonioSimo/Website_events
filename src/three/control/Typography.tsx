"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { useControl } from "@/animations/control/controlStore";
import { mixHex, palette, tones } from "@/lib/tokens";
import { loadTextureFonts } from "@/three/textures/proceduralTextures";
import { useControlKit } from "./kit";
import type { ControlLayout } from "./layout";
import { createShardMaterial } from "./shardMaterial";
import { buildWordShards, type WordShards } from "./typeShards";

type Built = { chaos: WordShards; control: WordShards };

/** Width / cap-height of a word in the given face (to size both words alike). */
function ratio(text: string, family: string) {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = `800 200px ${family}`;
  const m = ctx.measureText(text);
  return (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / m.actualBoundingBoxAscent;
}

/**
 * The visual signature of the section: CHAOS (cracked prussian lettering)
 * shatters into hundreds of shards that stream through the vortex and
 * rebuild CONTROL (solid ivory), which finally fuses into one piece.
 */
export function Typography({
  words,
  layout,
  shardsPerLetter,
  maxWidths,
  onBuilt,
}: {
  words: { from: string; to: string };
  layout: ControlLayout;
  shardsPerLetter: number;
  maxWidths: [number, number];
  onBuilt: () => void;
}) {
  const store = useControl();
  const { mat } = useControlKit();
  const [built, setBuilt] = useState<Built | null>(null);
  const core = useRef<THREE.Mesh>(null);
  const solid = useRef<THREE.Mesh>(null);
  const chaosMesh = useRef<THREE.Mesh>(null);
  const controlMesh = useRef<THREE.Mesh>(null);
  const sweep = useRef<THREE.Mesh>(null);
  const shadows = useRef<(THREE.Mesh | null)[]>([]);

  // Build both words from the site's typeface (fonts must be ready first).
  useEffect(() => {
    let alive = true;
    let result: Built | null = null;
    loadTextureFonts().then(async ({ sans }) => {
      try {
        await document.fonts.load(`800 120px ${sans}`, words.from + words.to);
      } catch {
        /* system fallback still renders */
      }
      if (!alive) return;
      const cap = Math.min(layout.capHeight, maxWidths[0] / ratio(words.from, sans), maxWidths[1] / ratio(words.to, sans));
      const depth = cap * 0.36;
      result = {
        chaos: buildWordShards(words.from, sans, { capHeight: cap, depth, shardsPerLetter, seed: 11 }),
        control: buildWordShards(words.to, sans, { capHeight: cap, depth, shardsPerLetter: shardsPerLetter * 0.85, seed: 23 }),
      };
      setBuilt(result);
    });
    return () => {
      alive = false;
      if (result) [result.chaos, result.control].forEach((w) => (w.shards.dispose(), w.solid.dispose()));
    };
  }, [words.from, words.to, layout.capHeight, shardsPerLetter, maxWidths]);

  useEffect(() => {
    if (built) onBuilt();
  }, [built, onBuilt]);

  const chaosMat = useMemo(
    () =>
      createShardMaterial({
        mode: 0,
        from: mixHex(palette.prussian, "#000000", 0.08),
        to: palette.coral,
        side: 0.55,
        glow: palette.coral,
        params: { roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.2, metalness: 0.1 },
      }),
    [],
  );
  const controlMat = useMemo(
    () =>
      createShardMaterial({
        mode: 1,
        from: mixHex(palette.coral, palette.sand, 0.25),
        to: palette.ivory,
        side: 0.8,
        glow: tones.coralSoft,
        params: { roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35 },
      }),
    [],
  );
  const solidMats = useMemo(() => {
    const front = new THREE.MeshPhysicalMaterial({ color: palette.ivory, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35 });
    // Matte walls: faceted outlines must not catch stripes of reflection.
    const side = new THREE.MeshStandardMaterial({ color: mixHex(palette.ivory, palette.sand, 0.75), roughness: 0.9, envMapIntensity: 0.6 });
    return [front, side];
  }, []);
  const coreMat = useMemo(() => new THREE.MeshBasicMaterial({ color: tones.prussianDeep, toneMapped: false }), []);
  const shadowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: palette.prussian, map: mat.glowIvory.map, transparent: true, depthWrite: false, opacity: 0.3 }), [mat]);
  useEffect(
    () => () => {
      [chaosMat.material, controlMat.material, ...solidMats, coreMat, shadowMat].forEach((m) => m.dispose());
    },
    [chaosMat, controlMat, solidMats, coreMat, shadowMat],
  );

  const deep = useMemo(() => new THREE.Color(tones.prussianDeep), []);
  const hot = useMemo(() => new THREE.Color(palette.coral), []);

  useFrame(({ clock }) => {
    const t = store.reduced ? 0 : clock.elapsedTime;
    for (const u of [chaosMat.uniforms, controlMat.uniforms]) {
      u.uTime.value = t;
      u.uCrack.value = store.crack;
      u.uFlight.value = store.flight;
      u.uAssemble.value = store.assemble;
      u.uMid.value.set(...layout.mid);
      u.uSpread.value.set(...layout.spread);
      u.uLift.value.set(...layout.lift);
    }
    chaosMat.uniforms.uOrigin.value.set(...layout.chaos);
    controlMat.uniforms.uOrigin.value.set(...layout.control);

    // Glowing fissures behind the cracking CHAOS shards.
    if (core.current) {
      // Only while the shards still cover it; it vanishes as they leave (never shrinks into a mini word).
      core.current.visible = store.flight < 0.12;
      coreMat.color.copy(deep).lerp(hot, Math.min(1, store.crack * 1.3) * (0.75 + 0.25 * Math.sin(t * 6)));
      core.current.scale.set(0.985, 0.985, 0.55);
    }
    if (chaosMesh.current) chaosMesh.current.visible = store.flight < 0.999;
    // CONTROL: shards until the fuse moment, then one solid piece.
    const fused = store.lock > 0.22;
    if (controlMesh.current) controlMesh.current.visible = store.assemble > 0.001 && !fused;
    if (solid.current) solid.current.visible = fused;
    if (sweep.current) {
      const m = sweep.current.material as THREE.MeshBasicMaterial;
      m.opacity = Math.sin(Math.PI * Math.min(1, store.lock)) * 0.85;
      sweep.current.visible = m.opacity > 0.01;
      const w = built?.control.width ?? 6;
      sweep.current.position.set(layout.control[0] - w / 2 - 0.6 + (w + 1.2) * store.lock, layout.control[1] + (built?.control.height ?? 1.5) / 2, layout.control[2] + 0.6);
    }
    const s0 = shadows.current[0];
    const s1 = shadows.current[1];
    if (s0) (s0.material as THREE.MeshBasicMaterial).opacity = 0.32 * (1 - store.flight);
    if (s1) (s1.material as THREE.MeshBasicMaterial).opacity = 0.3 * store.assemble;
  });

  const shadowMats = useMemo(() => [shadowMat.clone(), shadowMat.clone()], [shadowMat]);
  useEffect(() => () => shadowMats.forEach((m) => m.dispose()), [shadowMats]);

  if (!built) return null;
  const cw = built.chaos.width;
  const ow = built.control.width;
  return (
    <group>
      <mesh ref={chaosMesh} geometry={built.chaos.shards} material={chaosMat.material} frustumCulled={false} />
      <mesh ref={core} geometry={built.chaos.solid} material={coreMat} position={layout.chaos} />
      <mesh ref={controlMesh} geometry={built.control.shards} material={controlMat.material} frustumCulled={false} visible={false} />
      <mesh ref={solid} geometry={built.control.solid} material={solidMats} position={layout.control} visible={false} />
      <mesh ref={sweep} renderOrder={4} visible={false}>
        <planeGeometry args={[0.9, (built.control.height || 1.5) * 1.9]} />
        <meshBasicMaterial color={palette.ivory} map={mat.glowIvory.map} transparent depthWrite={false} toneMapped={false} opacity={0} />
      </mesh>
      {[layout.chaos, layout.control].map((p, i) => (
        <mesh
          key={i}
          ref={(el) => void (shadows.current[i] = el)}
          material={shadowMats[i]}
          position={[p[0], p[1] + 0.005, p[2] + 0.05]}
          rotation-x={-Math.PI / 2}
          scale={[(i ? ow : cw) * 1.25, built.chaos.height * 0.9, 1]}
        >
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  );
}
