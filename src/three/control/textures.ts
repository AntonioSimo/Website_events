import * as THREE from "three";

import { mixHex, palette, tones } from "@/lib/tokens";
import { canvas, toTexture } from "@/three/textures/proceduralTextures";

/**
 * Procedural artwork for FROM CHAOS TO CONTROL — all from brand tokens,
 * deliberately abstract (no invented labels, figures or product UI).
 */
const { ivory, sand, prussian, coral } = palette;
const deep = tones.prussianDeep;

function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** Billowing smoke puff (white, tinted by the material). */
function drawSmoke(S: number, seed: number) {
  const { c, ctx } = canvas(S, S);
  const r = rng(seed);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * S * 0.22;
    const x = S / 2 + Math.cos(a) * d;
    const y = S / 2 + Math.sin(a) * d * 0.8;
    const rad = S * (0.12 + r() * 0.16);
    const g = ctx.createRadialGradient(x - rad * 0.25, y - rad * 0.3, rad * 0.1, x, y, rad);
    const shade = Math.round(150 + r() * 105);
    g.addColorStop(0, `rgba(${shade},${shade},${shade},0.55)`);
    g.addColorStop(0.6, `rgba(${shade - 40},${shade - 40},${shade - 40},0.3)`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

/** A disordered calendar page: overlapping coral marks, crossed-out cells. */
function drawCalendarChaos(W: number, H: number) {
  const { c, ctx } = canvas(W, H);
  rr(ctx, 0, 0, W, H, W * 0.05, ivory);
  rr(ctx, 0, 0, W, H * 0.2, W * 0.05, mixHex(sand, prussian, 0.15));
  const cols = 5;
  const rows = 4;
  const gx = W * 0.08;
  const gy = H * 0.27;
  const cw = (W - gx * 2) / cols;
  const ch = (H - gy - H * 0.06) / rows;
  const marks = [1, 4, 7, 8, 12, 15, 17];
  for (let i = 0; i < cols * rows; i++) {
    const x = gx + (i % cols) * cw;
    const y = gy + Math.floor(i / cols) * ch;
    rr(ctx, x + 3, y + 3, cw - 6, ch - 6, 4, marks.includes(i) ? (i % 3 ? coral : mixHex(coral, ivory, 0.4)) : mixHex(ivory, sand, 0.45));
  }
  ctx.strokeStyle = prussian;
  ctx.lineWidth = W * 0.012;
  ctx.beginPath();
  ctx.moveTo(gx + cw * 1.2, gy + ch * 0.4);
  ctx.lineTo(gx + cw * 2.8, gy + ch * 1.6);
  ctx.moveTo(gx + cw * 2.8, gy + ch * 0.4);
  ctx.lineTo(gx + cw * 1.2, gy + ch * 1.6);
  ctx.stroke();
  return c;
}

/** Torn ticket stub: paper, perforation, abstract bars. */
function drawTicketStub(W: number, H: number) {
  const { c, ctx } = canvas(W, H);
  rr(ctx, 0, 0, W, H, H * 0.08, mixHex(sand, ivory, 0.35));
  ctx.strokeStyle = mixHex(sand, prussian, 0.35);
  ctx.setLineDash([H * 0.05, H * 0.05]);
  ctx.lineWidth = H * 0.025;
  ctx.beginPath();
  ctx.moveTo(W * 0.72, H * 0.08);
  ctx.lineTo(W * 0.72, H * 0.92);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = deep;
  ctx.lineWidth = H * 0.03;
  ctx.strokeRect(W * 0.06, H * 0.12, W * 0.6, H * 0.76);
  rr(ctx, W * 0.12, H * 0.3, W * 0.42, H * 0.14, H * 0.05, deep);
  rr(ctx, W * 0.12, H * 0.54, W * 0.28, H * 0.1, H * 0.04, coral);
  for (let i = 0; i < 6; i++) ctx.fillRect(W * (0.77 + i * 0.03), H * 0.25, W * 0.012, H * 0.5);
  return c;
}

/** Clock face (no numerals): ticks + two hands. */
function drawClock(S: number) {
  const { c, ctx } = canvas(S, S);
  ctx.fillStyle = ivory;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = deep;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    ctx.lineWidth = long ? S * 0.018 : S * 0.006;
    const r0 = S * (long ? 0.38 : 0.42);
    ctx.beginPath();
    ctx.moveTo(S / 2 + Math.cos(a) * r0, S / 2 + Math.sin(a) * r0);
    ctx.lineTo(S / 2 + Math.cos(a) * S * 0.46, S / 2 + Math.sin(a) * S * 0.46);
    ctx.stroke();
  }
  ctx.lineCap = "round";
  ctx.lineWidth = S * 0.03;
  ctx.beginPath();
  ctx.moveTo(S / 2, S / 2);
  ctx.lineTo(S / 2 + S * 0.2, S / 2 - S * 0.12);
  ctx.stroke();
  ctx.strokeStyle = coral;
  ctx.lineWidth = S * 0.015;
  ctx.beginPath();
  ctx.moveTo(S / 2, S / 2);
  ctx.lineTo(S / 2 - S * 0.06, S / 2 + S * 0.34);
  ctx.stroke();
  return c;
}

/** A laptop screen showing fragmented, overlapping windows. */
function drawBrokenScreen(W: number, H: number) {
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = deep;
  ctx.fillRect(0, 0, W, H);
  const r = rng(3);
  for (let i = 0; i < 6; i++) {
    const x = r() * W * 0.6;
    const y = r() * H * 0.6;
    rr(ctx, x, y, W * (0.25 + r() * 0.25), H * (0.2 + r() * 0.25), 6, i % 3 === 0 ? coral : i % 2 ? mixHex(prussian, ivory, 0.3) : prussian);
  }
  return c;
}

/** The unified platform panel: calendar grid + ordered list, aligned. */
function drawPanel(W: number, H: number) {
  const { c, ctx } = canvas(W, H);
  rr(ctx, 0, 0, W, H, W * 0.03, ivory);
  rr(ctx, 0, 0, W, H * 0.12, W * 0.03, prussian);
  ctx.fillStyle = prussian;
  ctx.fillRect(0, H * 0.08, W, H * 0.04);
  ctx.fillStyle = coral;
  ctx.beginPath();
  ctx.arc(W * 0.05, H * 0.06, H * 0.022, 0, Math.PI * 2);
  ctx.fill();
  rr(ctx, W * 0.09, H * 0.045, W * 0.14, H * 0.03, H * 0.015, mixHex(prussian, ivory, 0.45));
  // Calendar grid
  const gx = W * 0.05;
  const gy = H * 0.2;
  const cw = W * 0.068;
  const ch = H * 0.13;
  const booked = [2, 9, 10, 16, 23, 25];
  for (let i = 0; i < 35; i++) {
    const x = gx + (i % 7) * cw;
    const y = gy + Math.floor(i / 7) * ch;
    rr(ctx, x + 2, y + 2, cw - 4, ch - 4, 4, booked.includes(i) ? (i === 16 ? coral : mixHex(coral, ivory, 0.45)) : mixHex(ivory, sand, 0.4));
  }
  // Ordered list
  for (let i = 0; i < 4; i++) {
    const y = H * (0.22 + i * 0.17);
    ctx.fillStyle = i === 0 ? coral : prussian;
    ctx.beginPath();
    ctx.arc(W * 0.6, y + H * 0.04, H * 0.03, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, W * 0.65, y + H * 0.015, W * 0.28, H * 0.05, H * 0.025, mixHex(ivory, sand, 0.55));
    rr(ctx, W * 0.65, y + H * 0.08, W * 0.16, H * 0.03, H * 0.015, mixHex(ivory, sand, 0.8));
  }
  return c;
}

/** Soft radial (white → transparent). */
function drawGlow(S: number) {
  const { c, ctx } = canvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.4)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return c;
}

/** Floor: ivory, fading out at the edges (blends into the page). */
function drawFloor(S: number) {
  const { c, ctx } = canvas(S, S / 2);
  // Elliptical falloff: fully transparent on every edge, so the floor has no seam.
  ctx.setTransform(1, 0, 0, 0.5, 0, 0);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.5, "rgba(255,255,255,0.7)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return c;
}

export type ControlTextures = ReturnType<typeof createControlTextures>;

export function createControlTextures(scale: number, aniso: number) {
  const s = (v: number) => Math.round(v * scale);
  const t = {
    smoke: [toTexture(drawSmoke(s(256), 1), 1), toTexture(drawSmoke(s(256), 7), 1), toTexture(drawSmoke(s(256), 13), 1)],
    calendar: toTexture(drawCalendarChaos(s(384), s(320)), aniso),
    ticket: toTexture(drawTicketStub(s(384), s(160)), aniso),
    clock: toTexture(drawClock(s(256)), aniso),
    screen: toTexture(drawBrokenScreen(s(384), s(240)), aniso),
    panel: toTexture(drawPanel(s(768), s(512)), aniso),
    glow: toTexture(drawGlow(128), 1),
    floor: toTexture(drawFloor(512), 1),
  };
  const all = [...t.smoke, t.calendar, t.ticket, t.clock, t.screen, t.panel, t.glow, t.floor];
  return { ...t, dispose: () => all.forEach((x) => x.dispose()) };
}

export function disposeAll(list: (THREE.Material | THREE.BufferGeometry)[]) {
  list.forEach((x) => x.dispose());
}
