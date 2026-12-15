import * as THREE from "three";

/**
 * SHARD MATERIAL — physically lit (MeshPhysicalMaterial) with the whole
 * fracture → flight → reconstruction computed per vertex on the GPU.
 *
 *  mode 0 (CHAOS):   uCrack opens the letters (seams widen, shards jitter),
 *                    uFlight detaches them (right-most first) and flies each
 *                    one on a curved path into the central vortex, tumbling,
 *                    turning prussian → coral and shrinking away.
 *  mode 1 (CONTROL): uAssemble pulls fresh shards out of the vortex
 *                    (left-most first) and lands them on their exact slot,
 *                    coral → ivory, tumbling to rest.
 *
 * One draw call per word; no per-frame CPU work.
 */

const HEADER = /* glsl */ `
attribute vec3 aCentroid;
attribute vec4 aRand;
attribute float aOrder;
uniform float uMode;
uniform float uCrack;
uniform float uFlight;
uniform float uAssemble;
uniform float uTime;
uniform vec3 uOrigin;
uniform vec3 uMid;
uniform vec3 uSpread;
uniform vec3 uLift;
varying float vMix;
varying float vSide;
varying float vGlow;

mat3 rotAxis(vec3 axis, float a) {
  float s = sin(a), c = cos(a), oc = 1.0 - c;
  return mat3(
    oc * axis.x * axis.x + c,           oc * axis.x * axis.y + axis.z * s,  oc * axis.z * axis.x - axis.y * s,
    oc * axis.x * axis.y - axis.z * s,  oc * axis.y * axis.y + c,           oc * axis.y * axis.z + axis.x * s,
    oc * axis.z * axis.x + axis.y * s,  oc * axis.y * axis.z - axis.x * s,  oc * axis.z * axis.z + c);
}
vec3 bez(vec3 a, vec3 b, vec3 c, float t) { float u = 1.0 - t; return u * u * a + 2.0 * u * t * b + t * t * c; }
float inOut(float t) { return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0; }
float outCubic(float t) { float u = 1.0 - t; return 1.0 - u * u * u; }

void shardPose(out mat3 R, out vec3 P, out float S) {
  vec3 home = uOrigin + aCentroid;
  vec3 axis = normalize(aRand.xyz - 0.5 + vec3(0.001, 0.002, 0.003));
  vec3 spread = (aRand.zxy - 0.5) * uSpread;
  if (uMode < 0.5) {
    // Right-most shards (nearest CONTROL) leave first.
    float lp = clamp((uFlight - (1.0 - aOrder) * 0.42) / 0.58, 0.0, 1.0);
    float e = inOut(lp);
    float jitter = uCrack * (1.0 - lp) * 0.012 * sin(uTime * (9.0 + aRand.w * 7.0) + aRand.x * 40.0);
    vec3 crack = (aRand.xyz - 0.5) * vec3(0.07, 0.07, 0.34) * uCrack + vec3(jitter, jitter * 0.7, 0.0);
    vec3 p0 = home + crack;
    vec3 p1 = home + uLift * (0.55 + aRand.y) + vec3(0.0, 0.0, 0.6 + aRand.z * 1.4);
    vec3 p2 = uMid + spread;
    P = bez(p0, p1, p2, e);
    R = rotAxis(axis, uCrack * (aRand.w - 0.5) * 0.22 + e * (3.5 + aRand.w * 7.0));
    S = 1.0 - smoothstep(0.62, 1.0, lp);
    vMix = smoothstep(0.12, 0.7, lp);
    vGlow = sin(3.14159 * clamp(lp * 1.15, 0.0, 1.0)) * 0.9 + uCrack * (1.0 - lp) * 0.08;
  } else {
    // Left-most shards (nearest the vortex) land first.
    float la = clamp((uAssemble - aOrder * 0.4) / 0.6, 0.0, 1.0);
    float e = outCubic(la);
    vec3 p0 = uMid + spread * 1.15;
    vec3 p1 = mix(p0, home, 0.45) + uLift * (0.6 + aRand.y * 0.9) + vec3(0.0, 0.0, 0.8 + aRand.x * 1.2);
    P = bez(p0, p1, home, e);
    float rest = 1.0 - e;
    R = rotAxis(axis, rest * rest * (4.0 + aRand.w * 7.0));
    S = smoothstep(0.0, 0.28, la);
    vMix = smoothstep(0.45, 0.96, la);
    vGlow = sin(3.14159 * clamp(la * 1.1, 0.0, 1.0)) * 0.8;
  }
}
`;

export type ShardUniforms = {
  uMode: { value: number };
  uCrack: { value: number };
  uFlight: { value: number };
  uAssemble: { value: number };
  uTime: { value: number };
  uOrigin: { value: THREE.Vector3 };
  uMid: { value: THREE.Vector3 };
  uSpread: { value: THREE.Vector3 };
  uLift: { value: THREE.Vector3 };
  uColA: { value: THREE.Color };
  uColB: { value: THREE.Color };
  uSideShade: { value: number };
  uGlowColor: { value: THREE.Color };
};

export function createShardMaterial(opts: { mode: 0 | 1; from: string; to: string; side: number; glow: string; params: THREE.MeshPhysicalMaterialParameters }) {
  const uniforms: ShardUniforms = {
    uMode: { value: opts.mode },
    uCrack: { value: 0 },
    uFlight: { value: 0 },
    uAssemble: { value: 0 },
    uTime: { value: 0 },
    uOrigin: { value: new THREE.Vector3() },
    uMid: { value: new THREE.Vector3() },
    uSpread: { value: new THREE.Vector3(2.4, 1.6, 1.6) },
    uLift: { value: new THREE.Vector3(0.6, 1.2, 0) },
    uColA: { value: new THREE.Color(opts.from) },
    uColB: { value: new THREE.Color(opts.to) },
    uSideShade: { value: opts.side },
    uGlowColor: { value: new THREE.Color(opts.glow) },
  };
  const mat = new THREE.MeshPhysicalMaterial(opts.params);
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${HEADER}`)
      .replace(
        "#include <beginnormal_vertex>",
        `mat3 sR; vec3 sP; float sS; shardPose(sR, sP, sS);
         vec3 objectNormal = sR * vec3(normal);
         vSide = 1.0 - abs(normal.z);
         #ifdef USE_TANGENT
           vec3 objectTangent = vec3(tangent.xyz);
         #endif`,
      )
      .replace("#include <begin_vertex>", `vec3 transformed = sR * (position * sS) + sP;`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform vec3 uColA; uniform vec3 uColB; uniform float uSideShade; uniform vec3 uGlowColor;
         varying float vMix; varying float vSide; varying float vGlow;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         vec3 sBase = mix(uColA, uColB, vMix);
         diffuseColor.rgb = sBase * mix(1.0, uSideShade, smoothstep(0.3, 0.9, vSide));`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         totalEmissiveRadiance += uGlowColor * vGlow * 0.35;`,
      );
  };
  // Distinct program per mode (shader text differs only through uniforms, keep cache keys apart).
  mat.customProgramCacheKey = () => `shard-${opts.mode}`;
  return { material: mat, uniforms };
}
