"use client";

import { useEffect, useRef } from "react";

import type { gsap } from "@/animations/core/motion";
import type { HeroProgress } from "@/animations/hero/heroProgress";
import { buildHeroAutoplay } from "@/animations/hero/heroTimeline";

/**
 * Runs the time-based hero story. `running` pauses it (hero off-screen,
 * scene not ready yet); `reduced` rebuilds it as a stepped, movement-free loop.
 * Scrolling is never read or intercepted.
 */
export function useHeroAutoplay(store: HeroProgress, { running, reduced }: { running: boolean; reduced: boolean }) {
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const runningRef = useRef(running);

  useEffect(() => {
    const tl = buildHeroAutoplay(store, { reduced });
    tlRef.current = tl;
    if (runningRef.current) tl.play();
    return () => {
      tl.kill();
      tlRef.current = null;
    };
  }, [store, reduced]);

  useEffect(() => {
    runningRef.current = running;
    const tl = tlRef.current;
    if (!tl) return;
    if (running) tl.play();
    else tl.pause();
  }, [running]);
}
