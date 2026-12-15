import * as THREE from "three";

import { mixHex, palette, tones } from "@/lib/tokens";

/**
 * Custom shader materials for THE EVENT UNIVERSE.
 * All colours come from the brand tokens; every material exposes `uTime`.
 */

const VERT_UV = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vViewDir;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormalV = normalize(normalMatrix * normal);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

/**
 * Concert stage backdrop: a warm haze burst (coral → ivory core) over deep
 * prussian, with slowly sweeping light rays and a fine LED pixel grid.
 */
export function createStageScreenMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(tones.prussianDeep) },
      uMid: { value: new THREE.Color(mixHex(palette.prussian, palette.coral, 0.45)) },
      uHot: { value: new THREE.Color(palette.coral) },
      uCore: { value: new THREE.Color(mixHex(palette.ivory, palette.coral, 0.2)) },
    },
    vertexShader: VERT_UV,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uHot; uniform vec3 uCore;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - vec2(0.5, 0.18);
        float r = length(c * vec2(1.0, 1.25));
        float a = atan(c.x, c.y);
        float rays = 0.5 + 0.5 * sin(a * 14.0 + sin(uTime * 0.6) * 1.5);
        rays *= 0.5 + 0.5 * sin(a * 5.0 - uTime * 0.9);
        float haze = exp(-r * 2.6);
        float burst = clamp(haze * (0.65 + 0.55 * rays), 0.0, 1.0);
        vec3 col = mix(uDeep, uMid, smoothstep(0.05, 0.45, burst));
        col = mix(col, uHot, smoothstep(0.35, 0.8, burst));
        col = mix(col, uCore, smoothstep(0.78, 1.0, burst + 0.08 * sin(uTime * 2.1)));
        vec2 grid = fract(vUv * vec2(90.0, 48.0));
        float pix = smoothstep(0.0, 0.15, grid.x) * smoothstep(0.0, 0.15, grid.y);
        col *= 0.8 + 0.2 * pix;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Volumetric light cone (apex at the top). Soft fresnel edges, no additive glare on ivory. */
export function createBeamMaterial(color: string = palette.coral, strength = 0.42) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
    vertexShader: VERT_UV,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uStrength;
      varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewDir;
      void main() {
        float along = pow(vUv.y, 1.6);
        float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.4);
        gl_FragColor = vec4(uColor, along * edge * uStrength);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
