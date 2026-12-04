import { gsap } from "@/animations/core/motion";
import { HERO_LOOP_END, type HeroProgress } from "./heroProgress";

/**
 * HERO AUTOPLAY TIMELINE — time-driven, fully independent of scrolling.
 *
 * Story axis (read by the 3D storyboard):
 *   0 poster · 1 ticket · 2 pass · 3 headphones · 4 venue · 5 booking · 6 system
 *   6 → 7 the dashboard folds away and the poster re-forms; 7 ≡ 0, so the
 *   infinite repeat is seamless.
 *
 * Each object holds still for `hold`, then morphs into the next over `morph`
 * (the storyboard adds its own eased rest at both ends of every morph), so each
 * object reads clearly for ~2 s and a new transformation starts every ~2.8 s.
 */
export const AUTOPLAY = {
  hold: 1.3,
  morph: 1.5,
  ease: "sine.inOut",
  /** Reduced motion: one discrete change (no movement) per interval. */
  reducedInterval: 3.5,
} as const;

export function buildHeroAutoplay(store: HeroProgress, { reduced }: { reduced: boolean }) {
  store.reduced = reduced;
  const tl = gsap.timeline({ paused: true, repeat: -1 });
  tl.set(store, { value: 0 }, 0);

  if (reduced) {
    for (let k = 1; k < HERO_LOOP_END; k++) tl.set(store, { value: k }, k * AUTOPLAY.reducedInterval);
    tl.set({}, {}, HERO_LOOP_END * AUTOPLAY.reducedInterval);
    return tl;
  }

  for (let k = 1; k <= HERO_LOOP_END; k++) {
    tl.to(store, { value: k, duration: AUTOPLAY.morph, ease: AUTOPLAY.ease }, `+=${AUTOPLAY.hold}`);
  }
  return tl;
}
