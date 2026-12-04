# Development conventions

## Workflow
- Work in small stages; the hero must be reviewed and approved before new sections/pages.
- After visual changes, check representative viewports (see list below) at several story stages.
- Never present placeholders as final (brand name, menu items, translations, illustrative 3D UI).

## Colour & design tokens
- Only `src/lib/tokens.ts` contains hex values. Use Tailwind utilities (`bg-ivory`, `text-prussian`, `bg-sand`, `text-coral`, `text-muted`, `border-line`) or `var(--brand-*)` in CSS; import `palette` / `tones` / `mixHex` in TS/3D.
- Derived tones must be tints/shades of the four palette colours (no new hues, never green).

## Copy
- All user-facing strings in `messages/{en,it,nl}.json`. Keep keys identical across locales.
- Approved EN hero copy (headline, supporting text, "SCROLL TO EXPLORE", final statement) must not be rewritten without approval.

## Animation
- GSAP is the only animation engine; simple hovers use CSS transitions.
- Story animations: one timeline on a semantic axis (the hero uses a time-based autoplay loop, see `AUTOPLAY`); 3D reads a shared mutable store — never React state per frame. Never block or hijack scrolling.
- Every animation needs a reduced-motion path (opacity-only or stepped).

## 3D
- Client-only via `next/dynamic`, loaded after hydration.
- Mutate three.js objects inside `useFrame` (allowed by the lint override in `src/three/**`); dispose geometries/materials/textures on unmount.
- Prefer instancing, procedural textures, fake shadows. Respect `useDeviceTier` quality settings.
- Interface artwork stays abstract/illustrative (no invented features, numbers or labels).

## Responsive QA viewports
320×568 · 375×667 · 390×844 · 430×932 · 768×1024 · 820×1180 · 834×1194 · 1024×768 · 1180×820 · 1280×800 · 1440×900 · 1920×1080 · 2560×1440 · 844×390 (phone landscape).
Check: no horizontal overflow, no clipped/overlapping text, cue visible, 3D not covering copy, orientation change, reduced motion, no-WebGL fallback, free scrolling while the hero loop runs.

## Quality gates
`npm run lint` · `npx tsc --noEmit` · `npm run build` must pass before handing work over for review.
