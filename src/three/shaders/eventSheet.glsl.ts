/**
 * EVENT SHEET SHADER CHUNKS
 * Injected into MeshStandardMaterial so the sheet keeps physically based
 * lighting. One subdivided plane becomes, in sequence:
 *   poster → (fold) → ticket → (stretch + wrap) → wristband loop
 *   → (open arc) → headphone headband → (widen) → wedding arch → binder ring
 *
 * uSize  : sheet width (length along the strip) / height in world units
 * uFold  : fold angle of the part above the fold line (0 → π)
 * uVf    : fold line position as a fraction of height (visible part = 0…uVf)
 * uWave  : paper flutter amount   uCurl : static saddle curl (reference look)
 * uWrap  : total angle the strip wraps around the local Y axis (0 → ~2π)
 */
export const SHEET_VERTEX_HEAD = /* glsl */ `
uniform vec2 uSize;
uniform float uFold;
uniform float uVf;
uniform float uWave;
uniform float uCurl;
uniform float uWrap;
uniform float uTime;

vec3 sheetDeform(vec2 st) {
  float L = uSize.x;
  float H = uSize.y;
  float x = (st.x - 0.5) * L;
  float y = (st.y - 0.5) * H;
  float z = 0.0;

  // Fold: everything above the fold line rotates back around it.
  float sF = clamp(uFold / 3.14159265, 0.0, 1.0);
  float yf = -0.5 * H + H * uVf;
  if (y > yf) {
    float dy = y - yf;
    y = yf + dy * cos(uFold);
    z = -dy * sin(uFold) - 0.012 * smoothstep(0.55, 1.0, sF);
  }
  // Keep the visible (front) part centred while folded.
  y -= (-0.5 * H + 0.5 * H * uVf) * sF;

  // Paper behaviour: flutter + saddle curl.
  float nx = st.x - 0.5;
  float ny = st.y - 0.5;
  z += uWave * (0.07 * sin(nx * 4.0 + uTime * 0.8) * (0.6 + ny) + 0.045 * sin(ny * 5.0 - uTime * 0.6));
  z += uCurl * (0.38 * nx * nx - 0.16 * ny * ny + 0.22 * nx * ny);

  // Wrap around the local Y axis (band width stays along the ring axis).
  if (uWrap > 0.01) {
    float R = L / uWrap;
    float th = x / R;
    float r = R + z;
    x = r * sin(th);
    z = r * cos(th) - R;
  }
  return vec3(x, y, z);
}
`;

export const SHEET_BEGIN_NORMAL = /* glsl */ `
vec3 sheetP0 = sheetDeform(uv);
vec3 sheetPx = sheetDeform(uv + vec2(0.0015, 0.0));
vec3 sheetPy = sheetDeform(uv + vec2(0.0, 0.0015));
vec3 sheetN = cross(sheetPx - sheetP0, sheetPy - sheetP0);
vec3 objectNormal = length(sheetN) > 1e-10 ? normalize(sheetN) : vec3(0.0, 0.0, 1.0);
#ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
#endif
`;

export const SHEET_FRAGMENT_HEAD = /* glsl */ `
uniform sampler2D uTex0;
uniform sampler2D uTex1;
uniform sampler2D uTex2;
uniform sampler2D uTex3;
uniform sampler2D uTex4;
uniform sampler2D uTex5;
uniform float uTex;
uniform float uVf;
uniform vec3 uBack;
uniform vec3 uGlow;

vec4 sheetSample(float i, vec2 uvFull, vec2 uvVis) {
  if (i < 0.5) return texture2D(uTex0, uvFull);
  if (i < 1.5) return texture2D(uTex1, uvVis);
  if (i < 2.5) return texture2D(uTex2, uvVis);
  if (i < 3.5) return texture2D(uTex3, uvVis);
  if (i < 4.5) return texture2D(uTex4, uvVis);
  return texture2D(uTex5, uvVis);
}
`;

/** Replaces <map_fragment>: two artworks + a diagonal "print head" wipe. */
export const SHEET_MAP_FRAGMENT = /* glsl */ `
vec2 uvFull = vMapUv;
vec2 uvVis = vec2(vMapUv.x, clamp(vMapUv.y / max(uVf, 0.001), 0.0, 1.0));
float ti = floor(uTex + 1e-4);
float tf = clamp(uTex - ti, 0.0, 1.0);
float sweep = vMapUv.x * 0.75 + uvVis.y * 0.25;
float edge = tf * 1.3 - 0.15;
float reveal = tf < 1e-4 ? 0.0 : 1.0 - smoothstep(edge - 0.05, edge + 0.05, sweep);
vec4 sheetA = sheetSample(ti, uvFull, uvVis);
vec4 sheetB = sheetSample(ti + 1.0, uvFull, uvVis);
vec4 sheetColor = mix(sheetA, sheetB, reveal);
float sheetActive = step(1e-4, tf) * step(tf, 0.9999);
float glowLine = (1.0 - smoothstep(0.0, 0.035, abs(sweep - edge))) * sheetActive;
sheetColor.rgb = mix(sheetColor.rgb, uGlow, glowLine * 0.9);
if (!gl_FrontFacing) sheetColor.rgb = uBack;
diffuseColor *= sheetColor;
`;
