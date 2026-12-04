import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** Shared motion language — every animation on the site uses these tokens. */
export const motion = {
  ease: {
    /** Default editorial ease: fast start, long soft landing. */
    out: "expo.out",
    inOut: "power3.inOut",
    mask: "power4.inOut",
    linear: "none",
  },
  duration: { micro: 0.25, short: 0.45, base: 0.8, long: 1.2 },
  stagger: { lines: 0.08, items: 0.05 },
  /** Scroll smoothing for scrubbed timelines (seconds of catch-up). */
  scrub: { desktop: 0.7, touch: 0.45 },
} as const;

let registered = false;
export function registerGsap() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger);
  // Mobile browser toolbars resize the viewport while scrolling; refreshing on
  // those resizes causes jumps on iOS Safari / Chrome Android.
  ScrollTrigger.config({ ignoreMobileResize: true });
  registered = true;
}

export { gsap, ScrollTrigger };
