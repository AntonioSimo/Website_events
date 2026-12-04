"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import { createHeroProgress } from "@/animations/hero/heroProgress";
import { useHeroAutoplay } from "@/hooks/useHeroAutoplay";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { isWebGLAvailable } from "@/lib/webgl";
import styles from "./Hero.module.css";
import { HeroCopyBlock, HeroHeadline } from "./HeroContent";
import { HeroFallback } from "./HeroFallback";
import { HeroScrollIndicator } from "./HeroScrollIndicator";
import { SceneErrorBoundary } from "./SceneErrorBoundary";
import type { HeroCopy } from "./types";

// The 3D bundle (three + R3F + drei) loads only on the client, after hydration.
const HeroScene = dynamic(() => import("@/three/scenes/HeroScene"), { ssr: false });

type SceneState = "pending" | "loading" | "ready" | "unsupported";

export function HeroExperience({ copy, style }: { copy: HeroCopy; style?: CSSProperties }) {
  const rootRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const [store] = useState(createHeroProgress);
  const [scene, setScene] = useState<SceneState>("pending");
  const [active, setActive] = useState(true);
  const reduced = useReducedMotion();

  // Time-driven 3D story: starts once something is on screen, pauses off-screen.
  useHeroAutoplay(store, { running: active && (scene === "ready" || scene === "unsupported"), reduced });

  // Decide on WebGL after hydration; start loading the 3D when the browser is idle.
  useEffect(() => {
    if (!isWebGLAvailable()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- capability check runs client-only
      setScene("unsupported");
      return;
    }
    const start = () => setScene("loading");
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(start, { timeout: 600 });
      return () => window.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(start, 120);
    return () => window.clearTimeout(id);
  }, []);

  // Pause the loop and stop rendering when the hero leaves the viewport.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "80px" });
    io.observe(root);
    return () => io.disconnect();
  }, []);

  // Subtle pointer parallax for fine pointers only (never needed for touch).
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      store.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      store.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [store]);

  const onReady = useCallback(() => setScene("ready"), []);
  const onError = useCallback(() => setScene("unsupported"), []);

  return (
    <section ref={rootRef} className={styles.section} aria-labelledby="hero-title" style={style}>
      <div className={styles.frame}>
        <div className={styles.canvasLayer} data-ready={scene === "ready"}>
          {(scene === "loading" || scene === "ready") && (
            <SceneErrorBoundary onError={onError}>
              <HeroScene store={store} slotRef={slotRef} active={active} reduced={reduced} onReady={onReady} />
            </SceneErrorBoundary>
          )}
        </div>

        <div className={styles.grid}>
          <HeroHeadline copy={copy} />
          <HeroCopyBlock copy={copy} />
          <div ref={slotRef} className={styles.slot} role="img" aria-label={`${copy.sceneLabel} ${copy.illustrative}.`}>
            <HeroFallback store={store} hidden={scene === "ready"} />
          </div>
          <div className={styles.cueArea}>
            <HeroScrollIndicator label={copy.scroll} />
          </div>
        </div>
      </div>
    </section>
  );
}
