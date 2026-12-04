import * as THREE from "three";

import { BRAND_NAME } from "@/lib/constants";
import { mixHex, palette, tones } from "@/lib/tokens";

/**
 * PROCEDURAL ARTWORK
 * Every printed surface in the hero (poster, ticket, wristband, calendar,
 * dashboard…) is drawn here on a canvas from the brand tokens — no bitmaps,
 * no stock imagery. All interface artwork is deliberately abstract
 * (illustrative bars, no invented labels or figures).
 */

const { ivory, sand, prussian, coral } = palette;
const deep = tones.prussianDeep;

export type HeroTextureSet = {
  poster: THREE.CanvasTexture;
  ticket: THREE.CanvasTexture;
  band: THREE.CanvasTexture;
  leather: THREE.CanvasTexture;
  floral: THREE.CanvasTexture;
  metal: THREE.CanvasTexture;
  calendarHeader: THREE.CanvasTexture;
  calendarDays: THREE.CanvasTexture;
  cardTime: THREE.CanvasTexture;
  cardDate: THREE.CanvasTexture;
  slots: THREE.CanvasTexture[];
  passTag: THREE.CanvasTexture;
  dashHeader: THREE.CanvasTexture;
  dashStat: THREE.CanvasTexture;
  shadow: THREE.CanvasTexture;
  dispose: () => void;
};

export type TextureFonts = { display: string; sans: string };

/** Calendar grid layout shared by the 3D tiles and the day-number texture. */
export const CALENDAR = {
  cols: 7,
  rows: 5,
  tileW: 0.4,
  tileH: 0.34,
  gap: 0.055,
  /** Grid centre (calendar local space). */
  gridY: -0.34,
  /** June 2027 starts on a Tuesday (Mon-first grid → offset 1). */
  firstDayOffset: 1,
  days: 30,
  /** Highlighted (booked) day — the venue lands on this tile. */
  bookedDay: 12,
  panelW: 3.5,
  panelH: 2.95,
} as const;

export function tilePosition(index: number): [number, number] {
  const { cols, rows, tileW, tileH, gap, gridY } = CALENDAR;
  const c = index % cols;
  const r = Math.floor(index / cols);
  const gw = cols * tileW + (cols - 1) * gap;
  const gh = rows * tileH + (rows - 1) * gap;
  const x = -gw / 2 + tileW / 2 + c * (tileW + gap);
  const y = gridY + gh / 2 - tileH / 2 - r * (tileH + gap);
  return [x, y];
}

// ───────────────────────────────── helpers ─────────────────────────────────

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(w));
  c.height = Math.max(2, Math.round(h));
  const ctx = c.getContext("2d")!;
  return { c, ctx, W: c.width, H: c.height };
}

export function toTexture(c: HTMLCanvasElement, maxAniso: number) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

function grain(ctx: CanvasRenderingContext2D, W: number, H: number, amount: number, seed: number, dark: string = prussian) {
  const r = rng(seed);
  const n = Math.round((W * H) / 90);
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = r() * amount;
    ctx.fillStyle = r() > 0.5 ? dark : ivory;
    ctx.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  ctx.globalAlpha = 1;
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function punch(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  circle(ctx, x, y, r, "#000");
  ctx.restore();
}

// ───────────────────────────────── 01 POSTER ───────────────────────────────

function drawPoster(W: number, H: number, f: TextureFonts) {
  const { c, ctx } = canvas(W, H);
  const r = rng(7);

  const bg = ctx.createLinearGradient(0, 0, W * 0.3, H);
  bg.addColorStop(0, mixHex(prussian, ivory, 0.06));
  bg.addColorStop(0.55, prussian);
  bg.addColorStop(1, deep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Coral sun with halftone print texture
  const sx = W * 0.8, sy = H * 0.3, sr = W * 0.36;
  circle(ctx, sx, sy, sr, coral);
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, sr, 0, Math.PI * 2);
  ctx.clip();
  const step = W * 0.018;
  for (let y = sy - sr; y < sy + sr; y += step) {
    for (let x = sx - sr; x < sx + sr; x += step) {
      const k = (y - (sy - sr)) / (2 * sr);
      circle(ctx, x, y, step * 0.42 * k, mixHex(coral, deep, 0.35));
    }
  }
  ctx.restore();

  // Second, softer disc (layered depth)
  circle(ctx, W * 0.2, H * 0.62, W * 0.27, mixHex(coral, ivory, 0.12));
  ctx.globalAlpha = 0.9;
  circle(ctx, W * 0.2, H * 0.62, W * 0.18, mixHex(prussian, coral, 0.2));
  ctx.globalAlpha = 1;

  // Stage glow behind the crowd
  const glow = ctx.createRadialGradient(W * 0.55, H * 0.98, 0, W * 0.55, H * 0.98, W * 0.85);
  glow.addColorStop(0, mixHex(coral, ivory, 0.35));
  glow.addColorStop(0.45, coral + "cc");
  glow.addColorStop(1, coral + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, H * 0.5, W, H * 0.5);

  // Light beams
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) {
    const bx = W * (0.15 + i * 0.18);
    const g = ctx.createLinearGradient(bx, H, bx, H * 0.45);
    g.addColorStop(0, ivory + "30");
    g.addColorStop(1, ivory + "00");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - W * 0.02, H);
    ctx.lineTo(bx + (i - 2) * W * 0.09 - W * 0.08, H * 0.45);
    ctx.lineTo(bx + (i - 2) * W * 0.09 + W * 0.08, H * 0.45);
    ctx.lineTo(bx + W * 0.02, H);
    ctx.fill();
  }
  ctx.restore();

  // Crowd silhouettes — three rows, far rows tinted by atmosphere
  const rows = [
    { y: H * 0.84, s: 0.75, col: mixHex(deep, coral, 0.45), n: 22 },
    { y: H * 0.9, s: 0.95, col: mixHex(deep, coral, 0.2), n: 16 },
    { y: H * 0.97, s: 1.25, col: deep, n: 11 },
  ];
  for (const row of rows) {
    ctx.fillStyle = row.col;
    ctx.strokeStyle = row.col;
    ctx.lineCap = "round";
    for (let i = 0; i < row.n; i++) {
      const x = (i + r() * 0.8) * (W / row.n);
      const hr = W * 0.026 * row.s;
      const y = row.y + r() * H * 0.015;
      circle(ctx, x, y, hr, row.col);
      ctx.beginPath();
      ctx.ellipse(x, y + hr * 2.6, hr * 2.1, hr * 2, 0, 0, Math.PI * 2);
      ctx.fill();
      if (r() > 0.35) {
        const side = r() > 0.5 ? 1 : -1;
        const ang = -Math.PI / 2 + side * (0.15 + r() * 0.45);
        const len = hr * (4 + r() * 2.5);
        const ax = x + side * hr * 1.4, ay = y + hr * 1.6;
        const ex = ax + Math.cos(ang) * len, ey = ay + Math.sin(ang) * len;
        ctx.lineWidth = hr * 0.75;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        circle(ctx, ex, ey, hr * 0.55, row.col);
      }
    }
    ctx.fillRect(0, row.y + W * 0.06 * row.s, W, H);
  }

  // Typography
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = coral;
  ctx.font = `${W * 0.062}px ${f.display}`;
  ctx.fillText("LIVE  •  14.06.2027", W * 0.08, H * 0.1);

  ctx.save();
  ctx.translate(W * 0.075, H * 0.31);
  ctx.rotate(-0.05);
  ctx.fillStyle = ivory;
  ctx.shadowColor = deep + "88";
  ctx.shadowBlur = W * 0.02;
  ctx.shadowOffsetY = W * 0.008;
  ctx.font = `${W * 0.255}px ${f.display}`;
  ctx.fillText("MUSIC", 0, 0);
  ctx.font = `${W * 0.215}px ${f.display}`;
  ctx.fillText("FESTIVAL", 0, W * 0.22);
  ctx.restore();

  ctx.fillStyle = sand;
  ctx.font = `${W * 0.036}px ${f.display}`;
  ["MUSIC", "ART", "CULTURE"].forEach((t, i) => ctx.fillText(t, W * 0.1, H * 0.54 + i * W * 0.048));

  ctx.fillStyle = ivory;
  ctx.font = `600 ${W * 0.024}px ${f.sans}`;
  ctx.fillText(`${BRAND_NAME}. PRESENTS`, W * 0.08, H * 0.045 + W * 0.01);
  ctx.textAlign = "right";
  ctx.fillText("OPEN AIR ARENA", W * 0.92, H * 0.045 + W * 0.01);
  ctx.textAlign = "left";

  grain(ctx, W, H, 0.09, 11);
  // Thin printed border
  ctx.strokeStyle = ivory + "55";
  ctx.lineWidth = W * 0.004;
  ctx.strokeRect(W * 0.03, H * 0.022, W * 0.94, H * 0.956);
  return c;
}

// ───────────────────────────────── 02 TICKET ───────────────────────────────

function drawQR(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, seed: number) {
  const n = 25;
  const m = size / n;
  const r = rng(seed);
  ctx.fillStyle = prussian;
  const finder = (fx: number, fy: number) => {
    ctx.fillRect(x + fx * m, y + fy * m, 7 * m, 7 * m);
    ctx.clearRect(x + (fx + 1) * m, y + (fy + 1) * m, 5 * m, 5 * m);
    ctx.fillStyle = tones.paper;
    ctx.fillRect(x + (fx + 1) * m, y + (fy + 1) * m, 5 * m, 5 * m);
    ctx.fillStyle = prussian;
    ctx.fillRect(x + (fx + 2) * m, y + (fy + 2) * m, 3 * m, 3 * m);
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const inFinder = (i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9);
      if (!inFinder && r() > 0.52) ctx.fillRect(x + i * m, y + j * m, m + 0.5, m + 0.5);
    }
  finder(0, 0);
  finder(n - 7, 0);
  finder(0, n - 7);
}

export function drawTicket(W: number, H: number, f: TextureFonts) {
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = tones.paper;
  ctx.fillRect(0, 0, W, H);

  // Guilloche security lines
  ctx.strokeStyle = prussian + "12";
  ctx.lineWidth = 1;
  for (let k = 0; k < 14; k++) {
    ctx.beginPath();
    for (let x = 0; x <= W * 0.6; x += 6) {
      const y = H * 0.5 + Math.sin(x * 0.012 + k * 0.45) * H * 0.32 * Math.cos(k * 0.3);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.fillStyle = coral;
  ctx.fillRect(0, 0, W * 0.035, H);

  ctx.fillStyle = prussian;
  ctx.font = `800 ${H * 0.065}px ${f.sans}`;
  ctx.fillText(`${BRAND_NAME}.`, W * 0.07, H * 0.17);
  ctx.font = `${H * 0.23}px ${f.display}`;
  ctx.fillText("MUSIC", W * 0.07, H * 0.44);
  ctx.fillText("FESTIVAL", W * 0.07, H * 0.67);
  ctx.font = `800 ${H * 0.1}px ${f.sans}`;
  ctx.fillText("14.06.2027", W * 0.07, H * 0.83);
  ctx.fillStyle = tones.textMuted;
  ctx.font = `600 ${H * 0.06}px ${f.sans}`;
  ctx.fillText("OPEN AIR ARENA  ·  21:00", W * 0.07, H * 0.92);

  // Perforations
  const perf = [W * 0.6, W * 0.83];
  ctx.strokeStyle = prussian + "70";
  ctx.setLineDash([H * 0.025, H * 0.025]);
  ctx.lineWidth = 2;
  perf.forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, H * 0.08);
    ctx.lineTo(x, H * 0.92);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  drawQR(ctx, W * 0.635, H * 0.2, H * 0.6, 42);

  ctx.save();
  ctx.translate(W * 0.915, H * 0.5);
  ctx.fillStyle = prussian;
  ctx.textAlign = "center";
  ctx.font = `${H * 0.3}px ${f.display}`;
  ctx.fillText("GA", 0, H * 0.02);
  ctx.font = `700 ${H * 0.045}px ${f.sans}`;
  ctx.fillText("GENERAL", 0, H * 0.13);
  ctx.fillText("ADMISSION", 0, H * 0.19);
  ctx.fillStyle = coral;
  ctx.fillText("Nº 0427", 0, H * 0.3);
  ctx.restore();

  grain(ctx, W, H, 0.06, 5);

  // Physical cut-outs: notches on the perforation lines + toothed stub edge
  perf.forEach((x) => {
    punch(ctx, x, 0, H * 0.06);
    punch(ctx, x, H, H * 0.06);
  });
  const teeth = 14;
  for (let i = 0; i <= teeth; i++) punch(ctx, W, (i / teeth) * H, H * 0.028);
  return c;
}

// ───────────────────────────────── 03 PASS ─────────────────────────────────

export function drawBand(W: number, H: number, f: TextureFonts) {
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = coral;
  ctx.fillRect(0, 0, W, H);
  // Woven fabric
  for (let x = 0; x < W; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? mixHex(coral, deep, 0.1) : mixHex(coral, ivory, 0.08);
    ctx.fillRect(x, 0, 1.5, H);
  }
  for (let y = 0; y < H; y += 3) {
    ctx.fillStyle = mixHex(coral, deep, 0.08) + "80";
    ctx.fillRect(0, y, W, 1);
  }
  ctx.fillStyle = prussian;
  ctx.fillRect(0, 0, W, H * 0.13);
  ctx.fillRect(0, H * 0.87, W, H * 0.13);
  ctx.fillStyle = sand;
  ctx.fillRect(0, H * 0.15, W, H * 0.025);
  ctx.fillRect(0, H * 0.825, W, H * 0.025);

  ctx.fillStyle = ivory;
  ctx.font = `${H * 0.36}px ${f.display}`;
  ctx.textBaseline = "middle";
  const unit = `${BRAND_NAME}.   ACCESS   2027   ✦   `;
  const uw = ctx.measureText(unit).width;
  for (let x = -uw * 0.3; x < W; x += uw) ctx.fillText(unit, x, H * 0.52);
  grain(ctx, W, H, 0.08, 3);
  return c;
}

export function drawPassTag(W: number, H: number, f: TextureFonts) {
  const { c, ctx } = canvas(W, H);
  roundRect(ctx, 0, 0, W, H, H * 0.18, prussian);
  ctx.strokeStyle = sand;
  ctx.lineWidth = H * 0.025;
  ctx.beginPath();
  ctx.roundRect(H * 0.08, H * 0.08, W - H * 0.16, H - H * 0.16, H * 0.12);
  ctx.stroke();
  ctx.fillStyle = coral;
  ctx.font = `${H * 0.3}px ${f.display}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ALL ACCESS", W / 2, H * 0.42);
  ctx.fillStyle = ivory;
  ctx.font = `700 ${H * 0.12}px ${f.sans}`;
  ctx.fillText(`${BRAND_NAME}.  ·  2027`, W / 2, H * 0.72);
  return c;
}

// ───────────────────────────────── 04 HEADBAND ─────────────────────────────

function drawLeather(W: number, H: number, f: TextureFonts) {
  const { c, ctx } = canvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mixHex(prussian, ivory, 0.08));
  g.addColorStop(0.5, prussian);
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 0.16, 9, deep);
  ctx.strokeStyle = coral;
  ctx.lineWidth = Math.max(1, H * 0.05);
  ctx.setLineDash([H * 0.22, H * 0.14]);
  [0.16, 0.84].forEach((k) => {
    ctx.beginPath();
    ctx.moveTo(0, H * k);
    ctx.lineTo(W, H * k);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.fillStyle = mixHex(prussian, ivory, 0.25);
  ctx.font = `800 ${H * 0.36}px ${f.sans}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${BRAND_NAME}.`, W / 2, H * 0.53);
  return c;
}

// ───────────────────────────────── 05 VENUE ARCH ───────────────────────────

function drawFloral(W: number, H: number) {
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = mixHex(sand, prussian, 0.3);
  ctx.fillRect(0, 0, W, H);
  const r = rng(21);
  const cols = [ivory, ivory, coral, coral, tones.coralSoft, mixHex(ivory, sand, 0.4)];
  for (let i = 0; i < W * 0.9; i++) {
    const x = r() * W;
    const y = r() * H;
    const rad = H * (0.12 + r() * 0.2);
    const col = cols[Math.floor(r() * cols.length)];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 + r();
      circle(ctx, x + Math.cos(a) * rad * 0.5, y + Math.sin(a) * rad * 0.5, rad * 0.55, col);
    }
    circle(ctx, x, y, rad * 0.25, r() > 0.5 ? coral : sand);
  }
  return c;
}

function drawMetal(W: number, H: number) {
  const { c, ctx } = canvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, ivory);
  g.addColorStop(0.5, sand);
  g.addColorStop(1, mixHex(sand, prussian, 0.25));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const r = rng(4);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = (r() > 0.5 ? ivory : prussian) + "18";
    ctx.fillRect(0, r() * H, W, 1);
  }
  return c;
}

// ───────────────────────────────── 06 BOOKING ──────────────────────────────

function drawCalendarHeader(W: number, H: number, f: TextureFonts) {
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = prussian;
  ctx.textBaseline = "alphabetic";
  ctx.font = `${H * 0.62}px ${f.display}`;
  ctx.fillText("06", W * 0.02, H * 0.7);
  const w06 = ctx.measureText("06").width;
  ctx.fillStyle = coral;
  circle(ctx, W * 0.02 + w06 + H * 0.12, H * 0.62, H * 0.06, coral);
  ctx.fillStyle = tones.textMuted;
  ctx.font = `700 ${H * 0.2}px ${f.sans}`;
  ctx.fillText("2027", W * 0.02 + w06 + H * 0.26, H * 0.68);
  // Arrows
  [W * 0.86, W * 0.95].forEach((x, i) => {
    ctx.strokeStyle = prussian;
    ctx.lineWidth = H * 0.025;
    ctx.beginPath();
    ctx.arc(x, H * 0.48, H * 0.17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    const d = i === 0 ? -1 : 1;
    ctx.moveTo(x - d * H * 0.04, H * 0.4);
    ctx.lineTo(x + d * H * 0.04, H * 0.48);
    ctx.lineTo(x - d * H * 0.04, H * 0.56);
    ctx.stroke();
  });
  ctx.fillStyle = tones.line;
  ctx.fillRect(W * 0.02, H * 0.92, W * 0.96, H * 0.02);
  return c;
}

function drawCalendarDays(W: number, H: number, f: TextureFonts) {
  // Texture spans the grid area exactly (see BookingCalendar).
  const { c, ctx } = canvas(W, H);
  const { cols, rows, tileW, tileH, gap, firstDayOffset, days, bookedDay } = CALENDAR;
  const gw = cols * tileW + (cols - 1) * gap;
  const gh = rows * tileH + (rows - 1) * gap;
  const sx = W / gw;
  const sy = H / gh;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  for (let d = 1; d <= days; d++) {
    const i = d - 1 + firstDayOffset;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * (tileW + gap) * sx;
    const y = row * (tileH + gap) * sy;
    const booked = d === bookedDay;
    const busy = [5, 6, 19, 26].includes(d);
    ctx.fillStyle = booked ? ivory : busy ? prussian : prussian + "b0";
    ctx.font = `${booked ? 800 : 600} ${tileH * sy * 0.3}px ${f.sans}`;
    ctx.fillText(String(d).padStart(2, "0"), x + tileW * sx * 0.12, y + tileH * sy * 0.14);
    if (busy) circle(ctx, x + tileW * sx * 0.8, y + tileH * sy * 0.75, tileH * sy * 0.07, coral);
  }
  return c;
}

function drawBookingCard(W: number, H: number, f: TextureFonts, variant: "time" | "date") {
  const { c, ctx } = canvas(W, H);
  roundRect(ctx, 0, 0, W, H, H * 0.14, ivory);
  roundRect(ctx, 0, 0, W * 0.04, H, 0, variant === "time" ? coral : prussian);
  ctx.fillStyle = prussian;
  ctx.font = `${H * 0.4}px ${f.display}`;
  ctx.textBaseline = "middle";
  ctx.fillText(variant === "time" ? "19:30" : "12.06", W * 0.1, H * 0.42);
  // Abstract content lines (illustrative — no invented labels)
  roundRect(ctx, W * 0.46, H * 0.28, W * 0.36, H * 0.1, H * 0.05, prussian);
  roundRect(ctx, W * 0.46, H * 0.5, W * 0.26, H * 0.08, H * 0.04, sand);
  roundRect(ctx, W * 0.1, H * 0.72, W * 0.5, H * 0.07, H * 0.035, sand);
  circle(ctx, W * 0.9, H * 0.33, H * 0.09, variant === "time" ? coral : sand);
  return c;
}

function drawSlot(W: number, H: number, f: TextureFonts, label: string, active: boolean) {
  const { c, ctx } = canvas(W, H);
  roundRect(ctx, 0, 0, W, H, H / 2, active ? coral : ivory);
  if (!active) {
    ctx.strokeStyle = tones.line;
    ctx.lineWidth = H * 0.05;
    ctx.beginPath();
    ctx.roundRect(H * 0.03, H * 0.03, W - H * 0.06, H - H * 0.06, H / 2);
    ctx.stroke();
  }
  ctx.fillStyle = active ? ivory : prussian;
  ctx.font = `700 ${H * 0.42}px ${f.sans}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, W / 2, H * 0.53);
  return c;
}

// ───────────────────────────────── 07 SYSTEM ───────────────────────────────

function drawDashHeader(W: number, H: number, f: TextureFonts) {
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = prussian;
  ctx.font = `800 ${H * 0.36}px ${f.sans}`;
  ctx.textBaseline = "middle";
  ctx.fillText(`${BRAND_NAME}.`, W * 0.02, H * 0.52);
  const pills = [
    [0.3, 0.12, coral],
    [0.44, 0.1, sand],
    [0.56, 0.11, sand],
  ] as const;
  pills.forEach(([x, w, col]) => roundRect(ctx, W * x, H * 0.32, W * w, H * 0.36, H * 0.18, col));
  circle(ctx, W * 0.95, H * 0.5, H * 0.22, sand);
  circle(ctx, W * 0.95, H * 0.5, H * 0.1, prussian);
  return c;
}

export function drawDashStat(W: number, H: number) {
  const { c, ctx } = canvas(W, H);
  roundRect(ctx, 0, 0, W, H, H * 0.12, ivory);
  circle(ctx, W * 0.14, H * 0.3, H * 0.09, coral);
  roundRect(ctx, W * 0.26, H * 0.24, W * 0.46, H * 0.12, H * 0.06, sand);
  roundRect(ctx, W * 0.08, H * 0.52, W * 0.6, H * 0.2, H * 0.1, prussian);
  ctx.strokeStyle = coral;
  ctx.lineWidth = H * 0.04;
  ctx.beginPath();
  ctx.moveTo(W * 0.72, H * 0.8);
  ctx.lineTo(W * 0.8, H * 0.62);
  ctx.lineTo(W * 0.86, H * 0.7);
  ctx.lineTo(W * 0.94, H * 0.48);
  ctx.stroke();
  return c;
}

function drawShadow(W: number) {
  const { c, ctx } = canvas(W, W);
  const g = ctx.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
  g.addColorStop(0, prussian + "60");
  g.addColorStop(0.5, prussian + "22");
  g.addColorStop(1, prussian + "00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, W);
  return c;
}

// ───────────────────────────────── factory ─────────────────────────────────

function readFontFamily(variable: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v || fallback;
}

export async function loadTextureFonts(): Promise<TextureFonts> {
  const display = readFontFamily("--font-anton", "Impact, sans-serif");
  const sans = readFontFamily("--font-jakarta", "system-ui, sans-serif");
  try {
    await Promise.all([
      document.fonts.load(`64px ${display}`, "MUSIC"),
      document.fonts.load(`800 64px ${sans}`, "BRAND"),
      document.fonts.load(`600 64px ${sans}`, "OPEN"),
      document.fonts.load(`700 64px ${sans}`, "19"),
    ]);
  } catch {
    /* fall back to system fonts — artwork still renders */
  }
  return { display, sans };
}

export function createHeroTextures(fonts: TextureFonts, scale: number, maxAniso: number): HeroTextureSet {
  const s = (v: number) => Math.round(v * scale);
  const tex = (c: HTMLCanvasElement) => toTexture(c, maxAniso);

  const set = {
    poster: tex(drawPoster(s(1024), s(1434), fonts)),
    ticket: tex(drawTicket(s(1024), s(392), fonts)),
    band: tex(drawBand(s(1536), s(160), fonts)),
    leather: tex(drawLeather(s(768), s(64), fonts)),
    floral: tex(drawFloral(s(1536), s(64))),
    metal: tex(drawMetal(128, 32)),
    calendarHeader: tex(drawCalendarHeader(s(1024), s(180), fonts)),
    calendarDays: tex(drawCalendarDays(s(1024), s(620), fonts)),
    cardTime: tex(drawBookingCard(s(512), s(196), fonts, "time")),
    cardDate: tex(drawBookingCard(s(512), s(196), fonts, "date")),
    slots: [
      tex(drawSlot(s(256), s(84), fonts, "10:00", false)),
      tex(drawSlot(s(256), s(84), fonts, "14:30", false)),
      tex(drawSlot(s(256), s(84), fonts, "19:30", true)),
    ],
    passTag: tex(drawPassTag(s(384), s(192), fonts)),
    dashHeader: tex(drawDashHeader(s(1024), s(96), fonts)),
    dashStat: tex(drawDashStat(s(384), s(192))),
    shadow: tex(drawShadow(256)),
  };

  return {
    ...set,
    dispose() {
      Object.values(set).forEach((t) => (Array.isArray(t) ? t.forEach((x) => x.dispose()) : t.dispose()));
    },
  };
}
