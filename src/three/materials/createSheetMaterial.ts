import * as THREE from "three";

import {
  SHEET_BEGIN_NORMAL,
  SHEET_FRAGMENT_HEAD,
  SHEET_MAP_FRAGMENT,
  SHEET_VERTEX_HEAD,
} from "@/three/shaders/eventSheet.glsl";

export type SheetUniforms = {
  uSize: { value: THREE.Vector2 };
  uFold: { value: number };
  uVf: { value: number };
  uWave: { value: number };
  uCurl: { value: number };
  uWrap: { value: number };
  uTime: { value: number };
  uTex: { value: number };
  uBack: { value: THREE.Color };
  uGlow: { value: THREE.Color };
  uTex0: { value: THREE.Texture };
  uTex1: { value: THREE.Texture };
  uTex2: { value: THREE.Texture };
  uTex3: { value: THREE.Texture };
  uTex4: { value: THREE.Texture };
  uTex5: { value: THREE.Texture };
};

/**
 * Standard PBR material extended with the sheet deformation + artwork wipe.
 * Textures are ordered by story stage: poster, ticket, band, leather, floral, metal.
 */
export function createSheetMaterial(textures: THREE.Texture[], glow: string) {
  const uniforms: SheetUniforms = {
    uSize: { value: new THREE.Vector2(2.5, 3.5) },
    uFold: { value: 0 },
    uVf: { value: 0.5 },
    uWave: { value: 1 },
    uCurl: { value: 1 },
    uWrap: { value: 0 },
    uTime: { value: 0 },
    uTex: { value: 0 },
    uBack: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color(glow) },
    uTex0: { value: textures[0] },
    uTex1: { value: textures[1] },
    uTex2: { value: textures[2] },
    uTex3: { value: textures[3] },
    uTex4: { value: textures[4] },
    uTex5: { value: textures[5] },
  };

  const material = new THREE.MeshStandardMaterial({
    // `map` enables the UV attribute/varying; actual sampling is replaced below.
    map: textures[0],
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0,
    alphaTest: 0.5,
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${SHEET_VERTEX_HEAD}`)
      .replace("#include <beginnormal_vertex>", SHEET_BEGIN_NORMAL)
      .replace("#include <begin_vertex>", "vec3 transformed = sheetP0;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${SHEET_FRAGMENT_HEAD}`)
      .replace("#include <map_fragment>", SHEET_MAP_FRAGMENT);
  };
  material.customProgramCacheKey = () => "brand-event-sheet-v1";

  return { material, uniforms };
}
