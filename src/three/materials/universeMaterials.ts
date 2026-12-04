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

/** Concert LED wall: slow waves of coral over prussian with a pixel grid. */
export function createLedMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uA: { value: new THREE.Color(tones.prussianDeep) },
      uB: { value: new THREE.Color(palette.coral) },
      uC: { value: new THREE.Color(palette.ivory) },
    },
    vertexShader: VERT_UV,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC;
      varying vec2 vUv;
      void main() {
        vec2 grid = fract(vUv * vec2(64.0, 34.0));
        float pix = smoothstep(0.0, 0.12, grid.x) * smoothstep(0.0, 0.12, grid.y);
        float w = 0.5 + 0.5 * sin(vUv.x * 7.0 + uTime * 1.3) * cos(vUv.y * 4.0 - uTime * 0.8);
        float ring = smoothstep(0.08, 0.0, abs(length(vUv - vec2(0.5, 0.42)) - 0.18 - 0.04 * sin(uTime * 2.0)));
        vec3 col = mix(uA, uB, smoothstep(0.35, 0.95, w * (0.55 + vUv.y * 0.6)));
        col = mix(col, uC, ring * 0.9);
        col *= 0.72 + 0.28 * pix;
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

/** Energy flowing from the core to each world along a tube (uv.x = along the path). */
export function createFlowMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(palette.coral) },
      uBase: { value: new THREE.Color(mixHex(palette.coral, palette.sand, 0.4)) },
      uBoost: { value: 0 },
    },
    vertexShader: VERT_UV,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; uniform vec3 uBase; uniform float uBoost;
      varying vec2 vUv;
      void main() {
        float d = fract(vUv.x * 6.0 - uTime * 0.55);
        float pulse = smoothstep(0.0, 0.06, d) * (1.0 - smoothstep(0.12, 0.34, d));
        vec3 col = mix(uBase, uColor, pulse);
        float a = 0.38 + pulse * 0.62 + uBoost * 0.25;
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}
