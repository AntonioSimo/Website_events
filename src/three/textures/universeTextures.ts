import * as THREE from "three";

import { mixHex, palette, tones } from "@/lib/tokens";
import { canvas, drawDashStat, toTexture } from "./proceduralTextures";

/**
 * Procedural surfaces for THE EVENT UNIVERSE — drawn from the brand tokens,
 * no bitmaps. Marble veins, soft glows, contact shadow, exhibition artwork.
 */

function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ivory marble with sand / prussian-tinted veins. */
function drawMarble(S: number) {
  const { c, ctx } = canvas(S * 2, S);
  const W = S * 2;
  const H = S;
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, mixHex(palette.ivory, palette.sand, 0.12));
  bg.addColorStop(0.5, palette.ivory);
  bg.addColorStop(1, mixHex(palette.ivory, palette.sand, 0.2));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const r = rng(7);
  const vein = (width: number, alpha: number, color: string, blur: number) => {
    ctx.save();
    ctx.filter = `blur(${blur}px)`;
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    let x = r() * W;
    let y = -10;
    ctx.beginPath();
    ctx.moveTo(x, y);
    while (y < H + 10) {
      const nx = x + (r() - 0.35) * S * 0.22;
      const ny = y + r() * S * 0.12 + S * 0.03;
      ctx.quadraticCurveTo(x + (r() - 0.5) * S * 0.1, (y + ny) / 2, nx, ny);
      x = nx;
      y = ny;
    }
    ctx.stroke();
    ctx.restore();
  };
  for (let i = 0; i < 7; i++) vein(S * 0.03, 0.18, palette.sand, S * 0.02);
  for (let i = 0; i < 9; i++) vein(S * 0.004, 0.55, mixHex(palette.sand, palette.prussian, 0.25), 0.6);
  for (let i = 0; i < 5; i++) vein(S * 0.002, 0.5, mixHex(palette.sand, palette.coral, 0.3), 0.3);
  return c;
}

/** Radial glow (white core → transparent), tinted by the material colour. */
function drawGlow(S: number) {
  const { c, ctx } = canvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return c;
}

/** Soft contact shadow (prussian tint, never black). */
function drawShadow(S: number) {
  const { c, ctx } = canvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, palette.prussian + "52");
  g.addColorStop(0.45, palette.prussian + "24");
  g.addColorStop(1, palette.prussian + "00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return c;
}

/** Abstract exhibition artwork for the agency pavilion (shapes only, no text). */
function drawExhibit(W: number, H: number) {
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = palette.prussian;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = palette.ivory;
  ctx.beginPath();
  ctx.ellipse(W * 0.32, H * 0.42, W * 0.2, H * 0.17, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.coral;
  ctx.beginPath();
  ctx.arc(W * 0.66, H * 0.6, W * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.sand;
  ctx.beginPath();
  ctx.moveTo(W * 0.2, H * 0.86);
  ctx.quadraticCurveTo(W * 0.5, H * 0.62, W * 0.84, H * 0.86);
  ctx.lineTo(W * 0.84, H * 0.9);
  ctx.lineTo(W * 0.2, H * 0.9);
  ctx.fill();
  return c;
}

/** Keynote screen: wordmark-free abstract slide on prussian. */
function drawKeynote(W: number, H: number) {
  const { c, ctx } = canvas(W, H);
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, tones.prussianDeep);
  g.addColorStop(1, palette.prussian);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = palette.ivory;
  ctx.lineWidth = H * 0.025;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const x = W * (0.1 + (i / 40) * 0.8);
    const y = H * (0.62 - Math.sin(i * 0.32) * 0.12 - i * 0.006);
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = palette.coral;
  ctx.beginPath();
  ctx.arc(W * 0.78, H * 0.3, H * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mixHex(palette.prussian, palette.ivory, 0.35);
  ctx.fillRect(W * 0.1, H * 0.2, W * 0.3, H * 0.05);
  ctx.fillRect(W * 0.1, H * 0.3, W * 0.2, H * 0.05);
  return c;
}

export type UniverseTextures = {
  marble: THREE.Texture;
  glow: THREE.Texture;
  shadow: THREE.Texture;
  exhibit: THREE.Texture;
  keynote: THREE.Texture;
  dash: THREE.Texture;
  dispose: () => void;
};

export function createUniverseTextures(scale: number, maxAniso: number): UniverseTextures {
  const s = (v: number) => Math.round(v * scale);
  const t = {
    marble: toTexture(drawMarble(s(512)), maxAniso),
    glow: toTexture(drawGlow(128), 1),
    shadow: toTexture(drawShadow(256), 1),
    exhibit: toTexture(drawExhibit(s(384), s(512)), maxAniso),
    keynote: toTexture(drawKeynote(s(640), s(360)), maxAniso),
    dash: toTexture(drawDashStat(s(512), s(280)), maxAniso),
  };
  t.marble.wrapS = t.marble.wrapT = THREE.RepeatWrapping;
  return { ...t, dispose: () => Object.values(t).forEach((x) => x.dispose()) };
}
