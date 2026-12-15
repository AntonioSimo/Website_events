import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * SCULPTURAL TYPE → SHARDS
 *
 * Builds real extruded 3D lettering from the site's own typeface (no font
 * files, no textures): the word is rasterised on a canvas, every letter pixel
 * is assigned to its nearest Voronoi seed, each region's outline is traced
 * and simplified, then extruded. The shards therefore tile the letters
 * exactly — assembled they *are* the word; apart they are its fragments.
 *
 * Every shard's vertices are stored relative to its own centroid, with
 * per-shard attributes the shard shader uses to fly it through space:
 *   aCentroid (vec3, word space) · aRand (vec4) · aOrder (0 left → 1 right).
 */

export type WordShards = {
  /** All shards merged (one draw call). */
  shards: THREE.BufferGeometry;
  /** The same word as one solid piece (for the fused final state / crack glow). */
  solid: THREE.BufferGeometry;
  count: number;
  width: number;
  height: number;
};

type Pt = [number, number];

function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rasterise the word; returns an inside mask plus metrics. */
function rasterise(text: string, family: string, em: number) {
  const probe = document.createElement("canvas").getContext("2d")!;
  const font = `800 ${em}px ${family}`;
  probe.font = font;
  const m = probe.measureText(text);
  const pad = Math.ceil(em * 0.08);
  const ascent = Math.ceil(m.actualBoundingBoxAscent);
  const descent = Math.ceil(Math.max(0, m.actualBoundingBoxDescent));
  const W = Math.ceil(m.actualBoundingBoxRight + m.actualBoundingBoxLeft) + pad * 2;
  const H = ascent + descent + pad * 2;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.font = font;
  ctx.fillStyle = "#000";
  ctx.textBaseline = "alphabetic";
  const baseline = pad + ascent;
  ctx.fillText(text, pad + m.actualBoundingBoxLeft, baseline);
  const data = ctx.getImageData(0, 0, W, H).data;
  const inside = new Uint8Array(W * H);
  let count = 0;
  for (let i = 0; i < W * H; i++) {
    if (data[i * 4 + 3] > 127) {
      inside[i] = 1;
      count++;
    }
  }
  return { inside, W, H, baseline, ascent, count };
}

/** Trace region boundaries along pixel edges → closed loops per label. */
function traceLoops(labels: Int32Array, W: number, H: number, regions: number): Pt[][][] {
  const key = (x: number, y: number) => y * (W + 1) + x;
  const out: Map<number, number[]>[] = Array.from({ length: regions }, () => new Map());
  const add = (r: number, x0: number, y0: number, x1: number, y1: number) => {
    const k = key(x0, y0);
    const list = out[r].get(k);
    if (list) list.push(key(x1, y1));
    else out[r].set(k, [key(x1, y1)]);
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const L = labels[y * W + x];
      if (L < 0) continue;
      // Clockwise in image space (y down): region kept on the right.
      if (y === 0 || labels[(y - 1) * W + x] !== L) add(L, x, y, x + 1, y);
      if (x === W - 1 || labels[y * W + x + 1] !== L) add(L, x + 1, y, x + 1, y + 1);
      if (y === H - 1 || labels[(y + 1) * W + x] !== L) add(L, x + 1, y + 1, x, y + 1);
      if (x === 0 || labels[y * W + x - 1] !== L) add(L, x, y + 1, x, y);
    }
  }
  const loops: Pt[][][] = [];
  for (let r = 0; r < regions; r++) {
    const edges = out[r];
    const regionLoops: Pt[][] = [];
    for (const [start] of edges) {
      while (edges.get(start)?.length) {
        const loop: Pt[] = [];
        let cur = start;
        let prevDir = -1;
        let guard = 0;
        do {
          const nexts = edges.get(cur)!;
          let pick = 0;
          if (nexts.length > 1 && prevDir >= 0) {
            // Pinch point: prefer the right turn so touching components stay separate.
            const cx = cur % (W + 1);
            const cy = Math.floor(cur / (W + 1));
            let best = -1;
            nexts.forEach((n, i) => {
              const dx = (n % (W + 1)) - cx;
              const dy = Math.floor(n / (W + 1)) - cy;
              const dir = dx === 1 ? 0 : dy === 1 ? 1 : dx === -1 ? 2 : 3;
              const turn = (dir - prevDir + 4) % 4;
              const score = turn === 1 ? 3 : turn === 0 ? 2 : turn === 3 ? 1 : 0;
              if (score > best) {
                best = score;
                pick = i;
              }
            });
          }
          const nxt = nexts.splice(pick, 1)[0];
          const cx = cur % (W + 1);
          const cy = Math.floor(cur / (W + 1));
          const nx = nxt % (W + 1);
          const ny = Math.floor(nxt / (W + 1));
          prevDir = nx > cx ? 0 : ny > cy ? 1 : nx < cx ? 2 : 3;
          loop.push([cx, cy]);
          cur = nxt;
        } while (cur !== start && ++guard < 200000);
        if (loop.length >= 4) regionLoops.push(loop);
      }
    }
    loops.push(regionLoops);
  }
  return loops;
}

/** Ramer–Douglas–Peucker on an open polyline. */
function rdp(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0];
  const [bx, by] = pts[pts.length - 1];
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  let max = 0;
  let idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len;
    if (d > max) {
      max = d;
      idx = i;
    }
  }
  if (max <= eps) return [pts[0], pts[pts.length - 1]];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
}

function simplifyLoop(raw: Pt[], eps: number): Pt[] {
  // Pixel outlines are staircases: walking edge midpoints turns diagonal and
  // curved runs into straight lines (flat walls instead of striped facets).
  const mid = (l: Pt[]): Pt[] => l.map((p, i) => [(p[0] + l[(i + 1) % l.length][0]) / 2, (p[1] + l[(i + 1) % l.length][1]) / 2]);
  // The solid (finer eps) gets a second pass for genuinely smooth curves.
  const loop = eps < 1 ? mid(mid(raw)) : mid(raw);
  // Split the closed loop at its two farthest-apart points, simplify both halves.
  let far = 0;
  let best = 0;
  for (let i = 1; i < loop.length; i++) {
    const d = (loop[i][0] - loop[0][0]) ** 2 + (loop[i][1] - loop[0][1]) ** 2;
    if (d > best) {
      best = d;
      far = i;
    }
  }
  const a = rdp(loop.slice(0, far + 1), eps);
  const b = rdp([...loop.slice(far), loop[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

function area(p: Pt[]) {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i];
    const [x1, y1] = p[(i + 1) % p.length];
    s += x0 * y1 - x1 * y0;
  }
  return s / 2;
}

function inside(pt: Pt, poly: Pt[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Loops (pixel space) → extruded geometry in word space (baseline at y = 0, centred on x). */
function extrudeLoops(loops: Pt[][], eps: number, toWorld: (p: Pt) => Pt, depth: number) {
  const polys = loops
    .map((l) => simplifyLoop(l, eps).map(toWorld))
    .filter((p) => p.length >= 3 && Math.abs(area(p)) > 1e-5);
  // Pixel loops run clockwise in image space; with y flipped, outlines are negative, holes positive.
  const outers = polys.filter((p) => area(p) < 0);
  const holes = polys.filter((p) => area(p) > 0);
  if (!outers.length) return null;
  const shapes = outers.map((o) => new THREE.Shape(o.map(([x, y]) => new THREE.Vector2(x, y))));
  holes.forEach((h) => {
    const host = outers.findIndex((o) => inside(h[0], o));
    if (host >= 0) shapes[host].holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  });
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function buildWordShards(
  text: string,
  family: string,
  opts: { capHeight: number; depth: number; shardsPerLetter: number; seed: number; em?: number },
): WordShards {
  const em = opts.em ?? 170;
  const r = rasterise(text, family, em);
  const { W, H, inside: mask } = r;
  const scale = opts.capHeight / r.ascent;
  const width = W * scale;
  const toWorld = ([x, y]: Pt): Pt => [(x - W / 2) * scale, (r.baseline - y) * scale];

  // ── Voronoi seeds inside the letters (min-distance rejection = even shard sizes) ──
  const letters = [...text].filter((ch) => ch.trim()).length;
  const target = Math.max(8, Math.round(letters * opts.shardsPerLetter));
  const rand = rng(opts.seed);
  const minD = Math.sqrt(r.count / target) * 0.62;
  const seeds: Pt[] = [];
  let tries = 0;
  while (seeds.length < target && tries++ < target * 400) {
    const x = Math.floor(rand() * W);
    const y = Math.floor(rand() * H);
    if (!mask[y * W + x]) continue;
    if (seeds.some(([sx, sy]) => (sx - x) ** 2 + (sy - y) ** 2 < minD * minD)) continue;
    seeds.push([x, y]);
  }

  // ── Label every letter pixel with its nearest seed (bucketed search) ──
  const cell = Math.max(4, Math.ceil(minD * 1.5));
  const gw = Math.ceil(W / cell);
  const gh = Math.ceil(H / cell);
  const grid: number[][] = Array.from({ length: gw * gh }, () => []);
  seeds.forEach(([x, y], i) => grid[Math.floor(y / cell) * gw + Math.floor(x / cell)].push(i));
  const labels = new Int32Array(W * H).fill(-1);
  const solidLabels = new Int32Array(W * H).fill(-1);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!mask[y * W + x]) continue;
      solidLabels[y * W + x] = 0;
      const gx = Math.floor(x / cell);
      const gy = Math.floor(y / cell);
      let best = -1;
      let bd = Infinity;
      for (let ring = 0; ring < Math.max(gw, gh) && (best < 0 || ring <= 2); ring++) {
        for (let j = gy - ring; j <= gy + ring; j++) {
          for (let i = gx - ring; i <= gx + ring; i++) {
            if (i < 0 || j < 0 || i >= gw || j >= gh) continue;
            if (Math.max(Math.abs(i - gx), Math.abs(j - gy)) !== ring) continue;
            for (const s of grid[j * gw + i]) {
              const d = (seeds[s][0] - x) ** 2 + (seeds[s][1] - y) ** 2;
              if (d < bd) {
                bd = d;
                best = s;
              }
            }
          }
        }
      }
      labels[y * W + x] = best;
    }
  }

  // ── Shards ──
  const regionLoops = traceLoops(labels, W, H, seeds.length);
  const parts: THREE.BufferGeometry[] = [];
  const centroid = new THREE.Vector3();
  regionLoops.forEach((loops, i) => {
    if (!loops.length) return;
    const ng = extrudeLoops(loops, 1.1, toWorld, opts.depth);
    if (!ng) return;
    ng.computeBoundingBox();
    ng.boundingBox!.getCenter(centroid);
    // Positions relative to the shard's centroid, pulled in a hair so seams read as cracks.
    const pos = ng.getAttribute("position") as THREE.BufferAttribute;
    for (let v = 0; v < pos.count; v++) {
      pos.setXYZ(v, (pos.getX(v) - centroid.x) * 0.982, (pos.getY(v) - centroid.y) * 0.982, (pos.getZ(v) - centroid.z) * 0.995);
    }
    const n = pos.count;
    const cArr = new Float32Array(n * 3);
    const rArr = new Float32Array(n * 4);
    const oArr = new Float32Array(n);
    const rr = rng(opts.seed * 131 + i * 7919);
    const rv = [rr(), rr(), rr(), rr()];
    const order = (centroid.x + width / 2) / width;
    for (let v = 0; v < n; v++) {
      cArr.set([centroid.x, centroid.y, centroid.z], v * 3);
      rArr.set(rv, v * 4);
      oArr[v] = order;
    }
    ng.setAttribute("aCentroid", new THREE.BufferAttribute(cArr, 3));
    ng.setAttribute("aRand", new THREE.BufferAttribute(rArr, 4));
    ng.setAttribute("aOrder", new THREE.BufferAttribute(oArr, 1));
    ng.deleteAttribute("uv");
    parts.push(ng);
  });
  if (!parts.length) throw new Error(`No shards could be built for "${text}"`);
  const shards = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  shards.computeBoundingSphere();

  // ── Solid word (one piece, finer simplification) ──
  const solidLoops = traceLoops(solidLabels, W, H, 1)[0];
  const solid = extrudeLoops(solidLoops, 0.7, toWorld, opts.depth)!;

  return { shards, solid, count: parts.length, width, height: opts.capHeight };
}
