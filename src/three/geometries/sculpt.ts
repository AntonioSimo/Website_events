import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Procedural geometry for THE EVENT UNIVERSE sculpture:
 * swept bands (arches, ribbons), lattice truss, fluted columns, figures.
 */

type SweepOptions = {
  /** Band width across the path (u = 0…1 along the path). */
  width: number | ((u: number) => number);
  thickness: number;
  /** Direction the width spans, given u and the path tangent. */
  across: (u: number, tangent: THREE.Vector3) => THREE.Vector3;
  segments?: number;
};

/**
 * Sweeps a rectangular section along a curve → crisp-edged band
 * (each face is its own strip, so edges stay sharp and faces smooth).
 */
export function sweepBand(curve: THREE.Curve<THREE.Vector3>, opts: SweepOptions) {
  const n = opts.segments ?? 96;
  const width = typeof opts.width === "number" ? () => opts.width as number : opts.width;
  const P: THREE.Vector3[] = [];
  const W: THREE.Vector3[] = [];
  const N: THREE.Vector3[] = [];
  const hw: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u).normalize();
    const w = opts.across(u, t).clone();
    w.addScaledVector(t, -w.dot(t)).normalize();
    P.push(p);
    W.push(w);
    N.push(new THREE.Vector3().crossVectors(t, w).normalize());
    hw.push(width(u) / 2);
  }
  const th = opts.thickness / 2;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  // corner(i, sw, sn) = P + W*hw*sw + N*th*sn
  const corner = (i: number, sw: number, sn: number) => {
    const v = P[i].clone().addScaledVector(W[i], hw[i] * sw).addScaledVector(N[i], th * sn);
    return v;
  };
  const strip = (a: [number, number], b: [number, number], flip: boolean) => {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const v0 = corner(i, a[0], a[1]);
      const v1 = corner(i, b[0], b[1]);
      pos.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z);
      uv.push(i / n, 0, i / n, 1);
    }
    for (let i = 0; i < n; i++) {
      const p0 = base + i * 2;
      const q = [p0, p0 + 1, p0 + 2, p0 + 3];
      if (flip) idx.push(q[0], q[2], q[1], q[1], q[2], q[3]);
      else idx.push(q[0], q[1], q[2], q[1], q[3], q[2]);
    }
  };
  // Winding derived analytically: (a→b) × tangent gives the face normal.
  strip([-1, 1], [1, 1], true); // front (+N)
  strip([-1, -1], [1, -1], false); // back (-N)
  strip([1, -1], [1, 1], false); // top edge (+W)
  strip([-1, -1], [-1, 1], true); // bottom edge (-W)
  const cap = (i: number, flip: boolean) => {
    const base = pos.length / 3;
    for (const [sw, sn] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const v = corner(i, sw, sn);
      pos.push(v.x, v.y, v.z);
      uv.push(0, 0);
    }
    if (flip) idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    else idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  cap(0, true);
  cap(n, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Cylinder spanning two points. */
export function cylinderBetween(a: THREE.Vector3, b: THREE.Vector3, r: number, radial = 5) {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r, r, len, radial, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q);
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

/** Triangular lattice truss along a curve (3 chords + zig-zag bracing). */
export function trussGeometry(curve: THREE.Curve<THREE.Vector3>, size: number, segments: number, chordR: number, braceR: number) {
  const parts: THREE.BufferGeometry[] = [];
  const offs = [0, 1, 2].map((k) => {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
    return [Math.cos(a) * size, Math.sin(a) * size] as const;
  });
  const frames = curve.computeFrenetFrames(segments, false);
  const pts: THREE.Vector3[][] = [[], [], []];
  for (let i = 0; i <= segments; i++) {
    const p = curve.getPointAt(i / segments);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    offs.forEach(([x, y], k) => pts[k].push(p.clone().addScaledVector(N, x).addScaledVector(B, y)));
  }
  for (let k = 0; k < 3; k++) {
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts[k]), segments * 2, chordR, 6, false));
  }
  for (let i = 0; i < segments; i++) {
    for (let k = 0; k < 3; k++) {
      const k2 = (k + 1) % 3;
      const a = i % 2 ? pts[k][i] : pts[k2][i];
      const b = i % 2 ? pts[k2][i + 1] : pts[k][i + 1];
      parts.push(cylinderBetween(a, b, braceR, 4));
    }
  }
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
  parts.forEach((p) => p.dispose());
  return g;
}

/** Fluted column (classic grooves by radial modulation). */
export function flutedColumn(radius: number, height: number, flutes = 16, depth = 0.08) {
  const g = new THREE.CylinderGeometry(radius, radius, height, flutes * 4, 1, false);
  const p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r < radius * 0.5) continue;
    const a = Math.atan2(z, x);
    const k = 1 - depth * Math.pow(Math.abs(Math.sin((a * flutes) / 2)), 3);
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  g.translate(0, height / 2, 0);
  return g;
}

/** Stylised standing figure (body + head), optionally with raised arms. Height ≈ 1. */
export function figureGeometry(armsUp: boolean) {
  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.CapsuleGeometry(0.17, 0.42, 3, 8);
  body.translate(0, 0.38, 0);
  parts.push(body);
  const head = new THREE.SphereGeometry(0.12, 10, 8);
  head.translate(0, 0.86, 0);
  parts.push(head);
  if (armsUp) {
    for (const s of [-1, 1]) {
      const arm = new THREE.CapsuleGeometry(0.045, 0.36, 2, 6);
      arm.rotateZ(s * -0.35);
      arm.translate(s * 0.2, 0.95, 0);
      parts.push(arm);
    }
  }
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
  parts.forEach((p) => p.dispose());
  return g;
}

/** Merge geometries (non-indexed) and dispose the parts. */
export function merge(parts: THREE.BufferGeometry[]) {
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
  parts.forEach((p) => p.dispose());
  return g;
}
