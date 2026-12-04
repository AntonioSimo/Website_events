/**
 * BRAND DESIGN TOKENS — single source of truth.
 *
 * Official palette (approved 2026-12-03): Ivory + Sand + Prussian Blue + Coral Terracotta.
 * - CSS: injected as custom properties on <html> (see app/[locale]/layout.tsx) and
 *   exposed to Tailwind through `@theme inline` in styles/globals.css.
 * - 3D: imported directly by materials, lights and procedural textures.
 *
 * Never hardcode a hex value elsewhere: derive from these tokens with `mixHex`.
 */
export const palette = {
  /** Primary background. Bright, warm, clean. */
  ivory: "#F7F3EA",
  /** Secondary surfaces, alternating sections, cards, graphic details. */
  sand: "#D9CDB9",
  /** Text, headings, navigation, contrast and dark sections. */
  prussian: "#12334A",
  /** Accent: highlights, interactive states, visual details. Use sparingly. */
  coral: "#D87555",
} as const;

export type PaletteKey = keyof typeof palette;

/** Linear blend between two hex colors (sRGB space) — for tints/shades only. */
export function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (p: number, s: number) => (p >> s) & 255;
  const m = (s: number) =>
    Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${m(16)}${m(8)}${m(0)}`;
}

/** Semantic roles derived from the palette (UI + 3D share these). */
export const tones = {
  background: palette.ivory,
  surface: palette.sand,
  text: palette.prussian,
  textMuted: mixHex(palette.prussian, palette.ivory, 0.28),
  accent: palette.coral,
  /** Slightly deeper sand for hairlines, shadows on ivory. */
  line: mixHex(palette.sand, palette.prussian, 0.18),
  /** Prussian deepened for shadowed 3D areas (no new hue). */
  prussianDeep: mixHex(palette.prussian, "#000000", 0.35),
  /** Ivory paper slightly warmed by sand for printed 3D stock. */
  paper: mixHex(palette.ivory, palette.sand, 0.22),
  coralSoft: mixHex(palette.coral, palette.ivory, 0.45),
} as const;

/** CSS custom properties generated from the tokens. */
export const cssVariables: Record<string, string> = {
  "--brand-ivory": palette.ivory,
  "--brand-sand": palette.sand,
  "--brand-prussian": palette.prussian,
  "--brand-coral": palette.coral,
  "--brand-text-muted": tones.textMuted,
  "--brand-line": tones.line,
};
