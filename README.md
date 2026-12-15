# BRAND. — Event Technology Website

> **Status:** Homepage **hero only** — awaiting review. No other sections or pages are built yet.
> `BRAND.` is a **temporary wordmark** (see [Brand name](#brand-name)).

---

## 1. Project overview

A premium, immersive, multilingual marketing website for a software company serving the events industry. The creative direction is **Immersive Creative Tech**: oversized editorial typography, asymmetric compositions, a self-playing real-time 3D story and purposeful motion — designed independently for desktop, tablet and phone.

## 2. Business context

The company sells software to businesses that organise, promote, manage or sell access to events and experiences. Target markets: **Italy** and **the Netherlands**, with English also supported.

Commercial model (do not embellish): one-time purchase → remote installation appointment → configuration and installation assistance → permanent software licence without a mandatory recurring software subscription.
Not to be claimed unless confirmed: source-code / IP ownership, absence of transaction commissions, pricing, guarantees.

## 3. Products

1. **Widget Edition** — integrated booking + ticketing system.
2. **Website Edition** — website-building solution.
3. **Website + Widget Edition** — both combined.

## 4. Target audience

Event venues, wedding venues, wedding planners, concert and festival organisers, nightclubs/nightlife, event agencies, catering companies, experience/activity providers, event spaces. The site must feel equally relevant to a wedding venue and a festival — not music-only.

## 5. Brand positioning

Independence · control · innovation · creativity · confidence · professionalism · freedom · technological sophistication. A modern technology partner — a premium creative-tech startup, not legacy corporate software.

### Brand name

The final name is not decided. Change it in **one place**: `src/lib/constants.ts → BRAND_NAME`. It feeds the wordmark, metadata and the procedural 3D artwork (poster, ticket, wristband, dashboard).

## 6. Visual identity

Light, warm, editorial and premium; bright ivory base with strong Prussian contrast and measured coral energy. Avoid: generic SaaS templates, excess rounded cards/gradients/glassmorphism, stock imagery, green accents.

## 7. Colour palette (official — approved 2026-12-03)

| Token | Hex | Role |
|---|---|---|
| **Ivory** | `#F7F3EA` | Primary background — bright, warm, clean |
| **Sand** | `#D9CDB9` | Secondary surfaces, alternating sections, cards, details |
| **Prussian Blue** | `#12334A` | Text, headings, navigation, contrast, dark sections |
| **Coral Terracotta** | `#D87555` | Accent: highlights, interactive/active states — use sparingly |

Ivory replaced the earlier "Warm Cream" everywhere; the old value does not exist in the codebase.

**Single source of truth:** `src/lib/tokens.ts`
- `palette` (the four colours) and `tones` (semantic roles derived with `mixHex`, e.g. `textMuted`, `line`, `paper`, `prussianDeep` — tints/shades of the palette only, no new hues).
- CSS: injected on `<html>` as `--brand-*` custom properties (`app/[locale]/layout.tsx`) and exposed to Tailwind via `@theme inline` in `src/styles/globals.css` → `bg-ivory`, `text-prussian`, `bg-sand`, `text-coral`, `text-muted`…
- 3D: materials, lights, environment and every procedural texture import `palette`/`tones` directly.
- Rule: **no hardcoded hex values outside `tokens.ts`.**

Planned usage for future sections (from the palette brief): alternate Ivory / Sand section backgrounds; product cards on Ivory/Sand with Prussian text and Coral details; software demos on clean Ivory with Sand separators, Prussian navigation and Coral active states; footer and high-contrast sections on Prussian with Ivory text.

**Contrast notes:** Prussian on Ivory ≈ 11.8:1 (AAA). Coral `#D87555` on Ivory ≈ 2.9:1 — below WCAG AA even for large text. It is used for the approved headline line "YOUR RULES." (very large, decorative emphasis; the sentence is also fully conveyed in Prussian lines) and small accents. **Open decision:** see [Known issues](#21-known-issues).

### Typography

- **Plus Jakarta Sans** (400/500/600/800) — UI and headline (`--font-jakarta`), self-hosted via `next/font`.
- **Anton** — condensed display face used only inside the 3D poster/ticket artwork (`--font-anton`).
These are placeholder choices pending brand typography approval.

## 8. Technology stack

| Area | Choice | Version |
|---|---|---|
| Framework | Next.js App Router (Turbopack) | 16.5.0 |
| UI | React · TypeScript | 19.3.1 · 5 |
| Styling | Tailwind CSS v4 + CSS Modules for complex layout | 4.3 |
| Animation | GSAP + ScrollTrigger (only animation engine) | 3.15.1 |
| 3D | three · @react-three/fiber · @react-three/drei | 0.187 · 9.8.2 · 10.7.9 |
| i18n | next-intl | 4.16.3 |
| Icons | lucide-react | 1.x |
| Forms (future) | react-hook-form · zod | 7.x · 4.x (installed, unused yet) |
| Testing (dev) | Playwright (visual/responsive checks) | — |

Not installed on purpose: Framer Motion, Anime.js, Lenis (native scrolling is kept; no clear benefit yet).

## 9. Installation

```bash
npm install
```
Requires Node ≥ 20 (developed on Node 23).

## 10. Development commands

```bash
npm run dev     # http://localhost:3000 → redirects to /en
npm run build   # production build (static per locale)
npm run start   # serve the production build
npm run lint    # ESLint
npx tsc --noEmit
```

## 11. Project architecture

```
messages/                 en.json · it.json · nl.json (all user-facing strings)
src/
  proxy.ts                next-intl locale routing (Next 16 "proxy" = middleware)
  app/[locale]/           layout.tsx (fonts, tokens → CSS vars, intl provider) · page.tsx
  i18n/                   routing.ts · request.ts · navigation.ts
  lib/                    tokens.ts (palette) · constants.ts (BRAND_NAME, stages) · utils.ts · webgl.ts
  styles/globals.css      Tailwind v4 theme bridge, global base, focus, reduced motion
  hooks/                  useReducedMotion · useIsMobile · useDeviceTier (3D quality tiers)
  components/
    brand/Wordmark.tsx
    layout/Header.tsx · HeaderShell.tsx (ivory veil once past the hero)
    navigation/           LanguageSwitcher.tsx · MainNavigation.tsx (accessible menu overlay)
    sections/Hero/        Hero.tsx (server, strings) → HeroExperience.tsx (client orchestrator)
                          HeroContent.tsx · HeroScrollIndicator.tsx · HeroFallback.tsx
                          SceneErrorBoundary.tsx · Hero.module.css · types.ts
    sections/EventUniverse/  EventUniverse.tsx (server, strings) → UniverseExperience.tsx (client)
                          UniverseFallback.tsx · EventUniverse.module.css · types.ts
  animations/
    core/                 math.ts · keyframes.ts (numeric keyframe sampler) · motion.ts (tokens, GSAP setup)
    hero/                 heroProgress.ts (shared story value) · heroTimeline.ts (autoplay loop)
    universe/             universeStore.ts (scroll/pointer/focus/target store + actions)
  three/
    scenes/               HeroScene.tsx (Canvas, lights, env, perf) · HeroComposition.tsx (layout + objects)
                          UniverseScene.tsx (section 02 canvas)
    universe/             layout.ts (wide/tall layouts) · UniverseComposition.tsx (fit, drift, focus) · kit.ts (shared materials)
                          parts.tsx (Platform, Tree) · WeddingWorld · ConcertWorld · ClubWorld · AgencyWorld · UniverseDecor
    choreography/         storyboard.ts (all 3D keyframes on the story axis)
    objects/              EventSheet · EventVenue · BookingCalendar · ManagementDashboard · Decor
    materials/            createSheetMaterial.ts (PBR + shader injection) · universeMaterials.ts (stage haze screen, light beams)
    shaders/              eventSheet.glsl.ts
    geometries/           roundedBox.ts · sculpt.ts (swept bands, truss, fluted columns, figures)
    textures/             proceduralTextures.ts (all artwork drawn from tokens) · universeTextures.ts (marble, glows, exhibits)
```
Folders `components/ui`, `animations/{typography,transitions,microInteractions}` and `public/{fonts,icons,textures}` are reserved for upcoming work.

**Deviation from the suggested structure (intentional):** the brief listed separate `EventPoster/EventTicket/EventPass/Headphones` components. Because the poster, ticket, wristband, headband and arch are **one continuously deforming physical object**, they live in `EventSheet.tsx` (one mesh + one shader), with their poses in `storyboard.ts` and their artwork in `proceduralTextures.ts`.

## 12. Routing and internationalisation

- `/en`, `/it`, `/nl` (`localePrefix: "always"`), default `en`; `/` redirects by `Accept-Language`.
- All copy lives in `messages/*.json`; components receive strings only.
- Headline sizing adapts automatically to each language (longest line length → `--hl-chars`).
- **IT and NL translations are drafts** and need native-speaker/marketing approval (headline, supporting text, stage captions, final statement).

## 13. Animation architecture

- **Time-driven, scroll-independent** (approved change, 2026-12-04). The 3D story autoplays: each object holds still, then transforms into the next — a new transformation roughly every **2.8 s** (hold 1.3 s + morph 1.5 s, plus the storyboard's eased rest at both ends, so each object reads clearly for ~2 s). Timing lives in one place: `AUTOPLAY` in `src/animations/hero/heroTimeline.ts`.
- **One axis:** the story is a number `0 → 7` (`0 poster · 1 ticket · 2 pass · 3 headphones · 4 venue · 5 booking · 6 system`; `6 → 7` folds the dashboard away and re-forms the poster, and `7 ≡ 0`, so the infinite GSAP `repeat: -1` loop is seamless).
- `buildHeroAutoplay()` tweens the shared mutable `store.value`; the 3D scene reads it every frame (zero React re-renders). `useHeroAutoplay` plays/pauses it.
- **Scrolling is never read or intercepted:** no ScrollTrigger, no pinning, no wheel/touch listeners. The hero is exactly `100svh`; one normal scroll reaches the next section while the loop keeps running.
- The loop starts when the 3D (or the fallback) is on screen and **pauses when the hero leaves the viewport** (IntersectionObserver) or the tab is hidden (rAF).
- Hero typography is static (approved layout); the previous scroll-driven stage captions, progress bar and closing statement ("DIFFERENT EVENTS…") were removed from the hero. Their translations remain in `messages/*.json` (`Hero.stages`, `Hero.final`) for possible reuse.
- Shared motion tokens: `animations/core/motion.ts` (ScrollTrigger is still registered there for future sections).

## 14. 3D architecture

- Client-only, `next/dynamic` (`ssr:false`), loaded on `requestIdleCallback` after hydration → text is the LCP.
- Transparent canvas covering the hero frame **behind** the text (text is never obscured). The DOM `.slot` element decides *where and how big* the story is drawn: `HeroComposition` measures it and fits the 4.8×4.6 composition box into it.
- **Story continuity** (no cross-fades between unrelated objects):
  - Poster **folds in half** (vertex fold) and is re-cut to ticket proportions while a coral "print head" wipe reprints it as the ticket (perforations, notches, illustrative QR).
  - Ticket **stretches into a fabric strip and wraps into a loop** → wristband (+ access tag).
  - The loop **opens into an arc and stands up** → headband; ear cups assemble at its ends.
  - Headband **widens into the wedding arch**; ear cups become the **planters** at its feet; the table, chairs, place settings, candles and centrepiece assemble.
  - The table tilts to top-down and **lands on the booked date tile**; the calendar cascades in from that tile; the arch shrinks into a **binder ring**.
  - Calendar **docks into the dashboard**, the ticket returns as a panel, bars rise.
- `EventSheet` = `MeshStandardMaterial` + `onBeforeCompile` injection (fold, flutter, curl, wrap; normals by finite differences; 6-texture wipe; back-face colours).
- Lighting: hemisphere + 3 directional (ivory key, coral rim, sand fill) and a 64px procedural `Environment` of Lightformers (no network HDRs). `NeutralToneMapping` keeps palette colours true.
- Fake contact shadow (radial texture) instead of real-time shadows.
- Loop return (6→7): the dashboard rig folds away while the poster spins back in; decor offsets ease back to their start values.

### Section 02 — The Event Universe

Built from the approved visual reference (panoramic installation, centred headline, four-column sector index). The reference image is **not** used as an asset — everything is real geometry, materials and lights.

- **One installation, four worlds** on floating sculptural platforms (thick ivory slabs, recessed sand underside, fine rim that turns coral on focus):
  - **Weddings & Venues**: monumental ivory arch (swept band), pleated sheer drapes, dressed banquet table, 14 chairs, candles with flicker, floral centrepieces and tall floral stands, sculptural tree.
  - **Concerts & Festivals**: stage deck, arched lattice truss (procedural), haze screen (GLSL: coral burst + rays + LED grid), seven moving heads with volumetric beams, flown line arrays, instanced crowd (arms up/down) bouncing.
  - **Clubs & Nightlife**: glass rotunda with pulsing neon crown rings, light bars, animated dancefloor, balcony with guests, mirror ball, DJ booth, rope entrance; a prussian wave sweeps behind it.
  - **Agencies & Experiences**: deep prussian pavilion portal (extruded rounded frame), keynote screen, reception desk with host, freestanding exhibition panel, lounge, catering counter with cloches, gallery portal, trees.
  - **Binding sculpture** (`UniverseDecor`): marble plinth (procedural veins) with fluted columns, prussian ribbon in the foreground, ivory discs, interlocked ivory rings, coral/prussian/ivory spheres.
- **Two layouts** (`layout.ts`), chosen by the stage's aspect ratio: `wide` (≥ 1.25, left→right panorama as in the reference) and `tall` (two levels: concerts + clubs raised at the back, weddings + agencies in front) for phones and iPad portrait.
- **Fit**: the composition's real bounds (each mesh's box, projected) are fitted into the DOM `.stage`; free-floating spheres/rings (`userData.noFit`) may drift past it, like in the reference.
- **Autonomous life**: slow camera drift (yaw/pitch), platforms float out of phase, beams sweep, crowd bounces, neon breathes, dancefloor program, candles flicker, spheres and rings drift. Pointer parallax on `(pointer: fine)`.
- **Scroll accompanies, never drives**: a plain `ScrollTrigger` reports progress (no pin, no scrub) → a breath of camera tilt.
- **Sector index** = real `<button aria-pressed>`s. Hover/focus lifts that world and lights its rim coral; click glides the camera gently towards it for 8 s (click again to release).
- Shadows: PCF soft shadows on `high`/`medium` tiers (2048/1024 map), soft contact shadow everywhere. `low` tier: no shadows, no beams, fewer instances, static crowd/floor.
- Lazy: the chunk loads when the section is within 60% of a viewport; `frameloop="never"` off-screen; reduced motion → `demand` and a static pose. No WebGL → static CSS platforms with sector icons.

### Section 03 — From Chaos to Control

Built from the visual reference (dark chaotic world on the left, bright controlled world on the right, centred headline). Everything is real geometry; the reference image is not an asset.

- **Typography in 3D** (`three/control/typeShards.ts`): the word is rasterised with the site font (Plus Jakarta Sans 800), its pixels split into Voronoi cells, each cell's outline traced, smoothed, simplified and extruded → **hundreds of real 3D fragments** (≈ 40 per letter; 22 on the `low` tier) merged into one geometry. Each fragment carries its own centroid, random seed and left→right order as vertex attributes.
- **The transformation runs on the GPU** (`shardMaterial.ts`, `onBeforeCompile`): CHAOS cracks (fissures glow coral), its fragments lift, tumble and stream through a vortex while turning from prussian to coral; the CONTROL fragments fly in from the vortex and lock into the word letter by letter (ivory), then fuse into one solid word with a light sweep. Not a crossfade and not a mesh swap: every fragment travels in 3D.
- **Story timing** lives in one paused GSAP timeline (`animations/control/controlStore.ts`, ≈ 9.5 s): crack → flight → environment brightens → assemble → lock. The timeline writes a plain store that the scene reads each frame (no React re-renders).
- **Autonomous**: plays by itself each time the section is ≥ 35 % in view, holds the final state, rewinds (unseen) once the section has left the viewport. Scrolling is never read, blocked, pinned or snapped. An HTML **Replay the transformation** button restarts it.
- **Worlds**: left (`ChaosWorld`) — smoke billboards, broken prussian steps, tumbling calendar / tickets / clock / laptop with illustrative procedural faces, dark debris, coral spheres; it slows down as control takes over. Right (`ControlWorld`) — tiered ivory plinth with a prussian band, coral steps, coral and prussian arches with fins, the unified platform panel (slides in), a coral confirmation badge (pops on lock), rising bars, sculptural tree. `Debris` = instanced vortex stream. Lighting moves from cold/dramatic to bright/warm with the story.
- **Layouts** (`layout.ts`): `split` (stage aspect ≥ 1.5: desktop, laptop, iPad landscape, phone landscape) and `stack` (phones and iPad portrait: CHAOS storm above, CONTROL plinth below, fragments fall between them). The layout box is fitted into the DOM `.stage`; the 3D words shrink to fit their column (IT: CAOS → CONTROLLO, NL: CHAOS → CONTROLE).
- **Text**: headline, supporting copy and replay label are real HTML above the canvas; the scene has a full `role="img"` description.
- **Performance**: lazy chunk (within 80 % of a viewport), `frameloop="never"` off-screen, adaptive DPR (`PerformanceMonitor`), soft shadows only on `high`/`medium`, fewer fragments and debris on `low`.
- **Reduced motion**: one static frame telling the story at once (CHAOS cracked and breaking away, fragments mid-stream, CONTROL solid), `frameloop="demand"`, no replay button. **No WebGL**: static CSS split (broken CHAOS on prussian / aligned CONTROL on ivory).
- Dev-only QA hook: `window.__controlTimeline` (absent from production builds) to seek the sequence for screenshots.

## 15. Responsive design strategy

Art direction by **available space** (aspect ratio and height), not by device name:

| Layout | Condition | Composition |
|---|---|---|
| **Split** | `min-aspect-ratio: 23/20` | Headline + copy left, 3D right; cue bottom-left. Laptops, desktops, ultrawide, iPad landscape, phones landscape (extra tightening under 520px height). |
| **Stacked** | otherwise | Headline top, copy, large 3D below, cue at bottom. Phones, iPad portrait, narrow windows. |

- Fluid type: `font-size = min(column / (chars × 0.615em), height cap, max)`; copy and UI with `clamp()`.
- Hero height `100svh` (stable on iOS toolbars), `viewport-fit=cover` + `env(safe-area-inset-*)` on header and hero.
- Touch targets ≥ 44px; no hover-dependent functionality; 3D is non-interactive (no accidental gestures); pointer parallax only on `(pointer: fine)`.

## 16. Browser support

Targets: Chrome, Safari, Firefox (desktop), Safari iOS/iPadOS, Chrome Android. Requires WebGL for 3D; otherwise the static fallback is used.
**Tested so far:** headless Chromium only (Playwright, emulated viewports and touch). Safari, Firefox and physical devices are **not yet tested** — see [Known issues](#21-known-issues).

## 17. Performance strategy

- 3D chunk (~274 KB gzip) is lazy and idle-loaded; initial JS ~70 KB gzip on desktop.
- Device tiers (`useDeviceTier`): DPR caps (2 / 1.75 / 1.25), sheet subdivision (180×72 → 80×32), texture scale, antialias. drei `PerformanceMonitor` lowers DPR at runtime when FPS drops.
- Instancing for tiles, chairs, bars; merged chair geometry; no real-time shadows; procedural textures (no image downloads); objects hidden when not in their stage.
- Rendering **and the autoplay timeline** pause when the hero is off-screen (IntersectionObserver → `frameloop="never"` + `timeline.pause()`), so the loop never competes with scrolling further down.
- **Simplified version for low-power devices** (`tier: "low"`): lower DPR/geometry/textures, no idle float or paper flutter, and demand rendering — frames are drawn only while a transformation runs, none during holds.
- Reduced motion also uses demand rendering.
- Measured (production build, headless Chromium): **CLS 0**, LCP = headline/copy text at ~0.08–0.3 s (desktop GPU path / mobile with 4× CPU throttle). These are lab numbers, not field data.

## 18. Accessibility strategy

- Semantic `header` / `nav` / `main` / `section` / `h1`; skip link; `lang` per locale; `hrefLang` on language links; `aria-current` on active language.
- Menu overlay: `role="dialog"`, `aria-modal`, focus moved in, Tab trapped, Esc closes, focus returned.
- Visible coral focus rings; 44px targets.
- 3D slot is `role="img"` with a full description of the narrative (localised) + "illustrative visual" note; decorative captions/progress are `aria-hidden`.
- `prefers-reduced-motion`: no movement at all — the 3D story advances in discrete steps every 3.5 s (instant change, no morphing, no idle float); the whole narrative is still shown and described in the slot's `aria-label`.
- WebGL unavailable or scene error → static CSS poster + stage icons (hero is never blank).

## 19. Current implementation status

- **Hero:** approved (autoplay loop).
- **Section 02 — The Event Universe:** rebuilt on the visual reference (2026-12-15), pending review.
- **Section 03 — From Chaos to Control:** built on the visual reference (2026-12-15), pending review.
- Nothing else.

## 20. Completed components

Header (wordmark, language switcher, menu overlay placeholder) · Hero (headline, supporting copy, scroll indicator) · 7-stage 3D story on an automatic loop · reduced motion · WebGL fallback · design tokens · i18n EN/IT/NL · Section 02 (headline, subtitle, 3D installation of four sectors, accessible sector labels, static fallback) · Section 03 (headline, supporting copy, CHAOS → CONTROL fragment transformation in 3D, replay button, reduced-motion still, static fallback).

## 21. Known issues

- **Coral headline contrast** (≈2.9:1). Options: keep as approved, or a slightly deeper coral *for text only*. Decision pending.
- **Not tested** on Safari (macOS/iOS/iPadOS), Firefox, Chrome Android or physical devices; only emulated in headless Chromium.
- Screenshots were rendered with SwiftShader (software WebGL); real-GPU frame rates are not yet measured.
- Menu items are placeholders (pages don't exist); intentionally not links.
- IT/NL copy and stage captions are drafts; stage-caption wording (EN) is new copy awaiting approval.
- 3D artwork contains illustrative content (e.g. "MUSIC FESTIVAL", 14.06.2027, "OPEN AIR ARENA", QR pattern, abstract UI) — not real events or product screens.
- R3F 9.8 logs a `THREE.Clock` deprecation warning with three 0.187 (harmless, upstream).
- Fonts are provisional.
- Section 02: IT/NL headline and sector copy are drafts awaiting approval. Sector descriptions describe event types, not product features.
- Section 02: trees are sculptural sand (the reference shows green foliage; green is excluded from the palette). Real-GPU frame rate of the section not yet measured (screenshots via SwiftShader).
- Section 03: IT/NL copy and the 3D words (CAOS/CONTROLLO, CHAOS/CONTROLE) are drafts awaiting approval. Calendar, tickets, laptop screen and platform panel show abstract illustrative UI, not product screens. Trees are sculptural (no green). On very wide screens the outer props of both worlds bleed off the edges (as in the reference). Real-GPU frame rate not yet measured.
- **WCAG 2.2.2 (Pause, Stop, Hide):** the 3D loop runs indefinitely; reduced-motion users get a stepped version, but there is no visible pause control yet. Decision pending (a discreet pause button would add a UI element to the approved layout).

## 22. Future roadmap

1. Section 02 and Section 03 review → refinements.
2. Real-device QA (iPhone, iPad, Android) and Safari/Firefox.
3. Remaining homepage sections (Ivory/Sand rhythm), products, contact (react-hook-form + zod), footer (Prussian).
4. Page transitions, micro-interaction library, interactive product previews.
5. Final brand name, typography and approved translations.

## 23. Important technical decisions

- **Autoplay instead of scroll-driven story** (2026-12-04): the hero is one screen tall and never touches scrolling; the story runs on a GSAP time loop.
- **One morphing mesh** for poster → ticket → pass → headband → arch → ring; assembly transitions where topology differs.
- **DOM-driven 3D placement** (`.slot`) so CSS art direction controls the 3D per layout.
- **Procedural artwork from tokens** — no bitmap assets, palette changes propagate to 3D automatically.
- `cacheComponents` / `partialPrefetching` (Next 16 scaffold defaults) disabled for now; pages are fully static via `generateStaticParams` + `setRequestLocale`.
- `react-hooks/immutability` lint rule disabled only for `src/three/**` (per-frame mutation of three.js objects is intentional).

## 24. Environment variables

None required. Do not commit `.env*` files (already git-ignored).
