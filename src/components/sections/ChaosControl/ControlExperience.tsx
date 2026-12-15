"use client";

import { RotateCcw } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { buildControlTimeline, createControlStore, resetControl, stillControl } from "@/animations/control/controlStore";
import { gsap } from "@/animations/core/motion";
import { SceneErrorBoundary } from "@/components/sections/Hero/SceneErrorBoundary";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { isWebGLAvailable } from "@/lib/webgl";
import styles from "./ChaosControl.module.css";
import { ControlFallback } from "./ControlFallback";
import type { ControlCopy } from "./types";

const ControlScene = dynamic(() => import("@/three/scenes/ControlScene"), { ssr: false });

type SceneState = "idle" | "loading" | "ready" | "unsupported";

/**
 * SECTION 03 — FROM CHAOS TO CONTROL (client orchestrator).
 * The transformation plays on its own GSAP clock each time the section comes
 * into view; scrolling is never read, intercepted or blocked.
 */
export function ControlExperience({ copy, style }: { copy: ControlCopy; style?: CSSProperties }) {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [store] = useState(createControlStore);
  const [scene, setScene] = useState<SceneState>("idle");
  const [near, setNear] = useState(false);
  const [active, setActive] = useState(false);
  const [inView, setInView] = useState(false);
  const reduced = useReducedMotion();
  const timeline = useMemo(() => (typeof window === "undefined" ? null : buildControlTimeline(store)), [store]);
  const words = useMemo(() => copy.words, [copy.words]);

  // Lazy load near the section; render only while visible; play when well in view.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nearIo = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "80% 0px" });
    const activeIo = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "10% 0px" });
    const viewIo = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    nearIo.observe(root);
    activeIo.observe(root);
    viewIo.observe(root);
    return () => {
      nearIo.disconnect();
      activeIo.disconnect();
      viewIo.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!near || scene !== "idle") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client capability check
    setScene(isWebGLAvailable() ? "loading" : "unsupported");
  }, [near, scene]);

  // Story: reduced motion shows one static frame; otherwise play on entry,
  // rewind (unseen) once the section has fully left the viewport.
  useEffect(() => {
    if (!timeline) return;
    if (reduced) {
      timeline.pause();
      stillControl(store);
      return;
    }
    if (scene !== "ready") return;
    if (inView && timeline.progress() === 0) timeline.play(0);
    if (!active) {
      timeline.pause(0);
      resetControl(store);
    }
  }, [timeline, reduced, scene, inView, active, store]);

  useEffect(() => {
    // Development-only handle for deterministic visual QA (seek to any moment).
    if (process.env.NODE_ENV !== "production" && timeline) (window as unknown as { __controlTimeline?: unknown }).__controlTimeline = timeline;
    return () => void timeline?.kill();
  }, [timeline]);

  // Headline mask reveal (same language as section 02).
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced) return;
    const q = gsap.utils.selector(root);
    const segs = q("[data-c-seg]");
    const soft = q("[data-c-soft]");
    gsap.set(segs, { yPercent: 110 });
    gsap.set(soft, { autoAlpha: 0, y: 16 });
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        gsap.to(segs, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.08 });
        gsap.to(soft, { autoAlpha: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.1, delay: 0.3 });
      },
      { threshold: 0.2 },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      gsap.set([...segs, ...soft], { clearProps: "all" });
    };
  }, [reduced]);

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
  const replay = () => timeline?.play(0);

  return (
    <section ref={rootRef} className={styles.section} aria-labelledby="control-title" style={style}>
      <div className={styles.canvasLayer} data-ready={scene === "ready"}>
        {(scene === "loading" || scene === "ready") && (
          <SceneErrorBoundary onError={onError}>
            <ControlScene store={store} slotRef={stageRef} words={words} active={active} reduced={reduced} onReady={onReady} />
          </SceneErrorBoundary>
        )}
      </div>

      <header className={styles.intro}>
        <h2 id="control-title" className={styles.headline}>
          {copy.headline.map((line, i) => (
            <span key={i} className={styles.hLine} data-tone={i ? "control" : "chaos"}>
              {line.map((s, j) => (
                <span key={j} className={styles.mask}>
                  <span data-c-seg className={styles.seg}>
                    {s}
                  </span>
                </span>
              ))}
            </span>
          ))}
        </h2>
        <p className={styles.supporting} data-c-soft>
          {copy.supporting}
        </p>
      </header>

      <div ref={stageRef} className={styles.stage} role="img" aria-label={`${copy.sceneLabel} ${copy.illustrative}.`}>
        <ControlFallback words={copy.words} hidden={scene === "ready"} />
      </div>

      {scene === "ready" && !reduced && (
        <button type="button" className={styles.replay} onClick={replay}>
          <RotateCcw aria-hidden="true" className={styles.replayIcon} strokeWidth={1.75} />
          <span>{copy.replay}</span>
        </button>
      )}
    </section>
  );
}
