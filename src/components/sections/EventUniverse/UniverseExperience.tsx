"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import { gsap, registerGsap, ScrollTrigger } from "@/animations/core/motion";
import { createUniverseStore, focusSector, setAnchored, turnToSector } from "@/animations/universe/universeStore";
import { SceneErrorBoundary } from "@/components/sections/Hero/SceneErrorBoundary";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { palette } from "@/lib/tokens";
import { isWebGLAvailable } from "@/lib/webgl";
import { SECTOR_KEYS } from "@/three/universe/layout";
import styles from "./EventUniverse.module.css";
import type { UniverseCopy } from "./types";
import { UniverseFallback } from "./UniverseFallback";

const UniverseScene = dynamic(() => import("@/three/scenes/UniverseScene"), { ssr: false });

type SceneState = "idle" | "loading" | "ready" | "unsupported";
const LINE_COLORS = [palette.prussian, palette.coral];
/** Labels float on the 3D only where there is room; short landscape screens (phones sideways) use the list. */
const SPLIT_QUERY = "(min-aspect-ratio: 23/20) and (min-height: 521px)";

export function UniverseExperience({ copy, style }: { copy: UniverseCopy; style?: CSSProperties }) {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [store] = useState(createUniverseStore);
  const [scene, setScene] = useState<SceneState>("idle");
  const [near, setNear] = useState(false);
  const [active, setActive] = useState(false);
  const [split, setSplit] = useState(false);
  const reduced = useReducedMotion();
  const anchored = split && scene === "ready";

  useEffect(() => setAnchored(store, anchored), [store, anchored]);

  // Layout mode (labels anchored to 3D only in landscape compositions).
  useEffect(() => {
    const m = window.matchMedia(SPLIT_QUERY);
    const on = () => setSplit(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  // Lazy: load the 3D when the section approaches; render only while visible.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nearIo = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "60% 0px" });
    const activeIo = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "10% 0px" });
    nearIo.observe(root);
    activeIo.observe(root);
    return () => {
      nearIo.disconnect();
      activeIo.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!near || scene !== "idle") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client capability check
    setScene(isWebGLAvailable() ? "loading" : "unsupported");
  }, [near, scene]);

  // Scroll only *accompanies* the scene (subtle elevation); it never drives it.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    registerGsap();
    const st = ScrollTrigger.create({
      trigger: root,
      start: "top bottom",
      end: "bottom top",
      onUpdate: (self) => {
        store.scroll = self.progress;
      },
    });
    return () => st.kill();
  }, [store]);

  // Headline mask reveal the first time the section comes into view.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced) return;
    const q = gsap.utils.selector(root);
    const segs = q("[data-u-seg]");
    const soft = q("[data-u-soft]");
    gsap.set(segs, { yPercent: 110 });
    gsap.set(soft, { autoAlpha: 0, y: 16 });
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        gsap.to(segs, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.08 });
        gsap.to(soft, { autoAlpha: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.1, delay: 0.25 });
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
  const interactive = scene === "ready";

  const focus = (i: number) => focusSector(store, i);
  const turnTo = (i: number) => turnToSector(store, i);

  return (
    <section ref={rootRef} className={styles.section} aria-labelledby="universe-title" style={style}>
      <div className={styles.canvasLayer} data-ready={scene === "ready"}>
        {(scene === "loading" || scene === "ready") && (
          <SceneErrorBoundary onError={onError}>
            <UniverseScene store={store} slotRef={stageRef} active={active} reduced={reduced} onReady={onReady} />
          </SceneErrorBoundary>
        )}
      </div>

      <div className={styles.intro}>
        <p className={styles.eyebrow} data-u-soft>
          <span className={styles.eyebrowIndex}>02</span>
          <span className={styles.eyebrowRule} aria-hidden="true" />
          <span>{copy.eyebrow}</span>
        </p>
        <h2 id="universe-title" className={styles.headline}>
          {copy.headline.map((line, i) => (
            <span key={i} className={styles.hLine} style={{ color: LINE_COLORS[i] }}>
              {line.map((s, j) => (
                <span key={j} className={styles.mask}>
                  <span data-u-seg className={styles.seg}>
                    {s}
                  </span>
                </span>
              ))}
            </span>
          ))}
        </h2>
        <p className={styles.subtitle} data-u-soft>
          {copy.subtitle}
        </p>
      </div>

      <div ref={stageRef} className={styles.stage} role="img" aria-label={`${copy.sceneLabel} ${copy.illustrative}.`}>
        <UniverseFallback hidden={scene === "ready"} />
      </div>

      <ul className={styles.sectors} aria-label={copy.sectorsLabel} data-anchored={anchored}>
        {SECTOR_KEYS.map((k, i) => {
          const s = copy.sectors[k];
          const content = (
            <>
              <span className={styles.sectorIndex}>{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.sectorName}>{s.name}</span>
              <span className={styles.sectorText}>{s.text}</span>
            </>
          );
          return (
            <li key={k} className={styles.sector} ref={(el) => void (store.labels[i] = el)}>
              {interactive ? (
                <button
                  type="button"
                  className={styles.sectorButton}
                  aria-label={`${s.name} — ${s.text} ${s.action}`}
                  onPointerEnter={() => focus(i)}
                  onPointerLeave={() => focus(-1)}
                  onFocus={() => focus(i)}
                  onBlur={() => focus(-1)}
                  onClick={() => turnTo(i)}
                >
                  {content}
                </button>
              ) : (
                <div className={styles.sectorButton} data-static="true">
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
