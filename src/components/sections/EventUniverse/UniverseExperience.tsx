"use client";

import { Disc3, Gem, Music, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import { gsap, registerGsap, ScrollTrigger } from "@/animations/core/motion";
import { createUniverseStore, focusSector, turnToSector } from "@/animations/universe/universeStore";
import { SceneErrorBoundary } from "@/components/sections/Hero/SceneErrorBoundary";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { isWebGLAvailable } from "@/lib/webgl";
import { SECTOR_KEYS } from "@/three/universe/layout";
import styles from "./EventUniverse.module.css";
import type { UniverseCopy } from "./types";
import { UniverseFallback } from "./UniverseFallback";

const UniverseScene = dynamic(() => import("@/three/scenes/UniverseScene"), { ssr: false });

type SceneState = "idle" | "loading" | "ready" | "unsupported";
const ICONS = { weddings: Gem, concerts: Music, clubs: Disc3, agencies: Sparkles } as const;

export function UniverseExperience({ copy, style }: { copy: UniverseCopy; style?: CSSProperties }) {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [store] = useState(createUniverseStore);
  const [scene, setScene] = useState<SceneState>("idle");
  const [near, setNear] = useState(false);
  const [active, setActive] = useState(false);
  const [current, setCurrent] = useState(-1);
  const reduced = useReducedMotion();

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

  // Scroll only *accompanies* the scene (a breath of camera tilt); it never drives it.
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
        gsap.to(soft, { autoAlpha: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.08, delay: 0.25 });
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

  // The pressed state follows the 3D focus hold, then releases.
  useEffect(() => {
    if (current < 0) return;
    const id = window.setTimeout(() => setCurrent(-1), Math.max(0, store.targetUntil - performance.now()));
    return () => window.clearTimeout(id);
  }, [current, store]);

  const onReady = useCallback(() => setScene("ready"), []);
  const onError = useCallback(() => setScene("unsupported"), []);
  const interactive = scene === "ready";

  const select = (i: number) => {
    const next = current === i ? -1 : i;
    turnToSector(store, next, next < 0 ? 0 : 8000);
    setCurrent(next);
  };

  return (
    <section ref={rootRef} className={styles.section} aria-labelledby="universe-title" style={style}>
      <div className={styles.canvasLayer} data-ready={scene === "ready"}>
        {(scene === "loading" || scene === "ready") && (
          <SceneErrorBoundary onError={onError}>
            <UniverseScene store={store} slotRef={stageRef} active={active} reduced={reduced} onReady={onReady} />
          </SceneErrorBoundary>
        )}
      </div>

      <header className={styles.intro}>
        <p className={styles.eyebrow} data-u-soft>
          <span className={styles.eyebrowRule} aria-hidden="true" />
          <span>{copy.eyebrow}</span>
          <span className={styles.eyebrowRule} aria-hidden="true" />
        </p>
        <h2 id="universe-title" className={styles.headline}>
          {copy.headline.map((line, i) => (
            <span key={i} className={styles.hLine}>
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
      </header>

      <div ref={stageRef} className={styles.stage} role="img" aria-label={`${copy.sceneLabel} ${copy.illustrative}.`}>
        <UniverseFallback hidden={scene === "ready"} />
      </div>

      <ul className={styles.sectors} aria-label={copy.sectorsLabel}>
        {SECTOR_KEYS.map((k, i) => {
          const s = copy.sectors[k];
          const Icon = ICONS[k];
          const content = (
            <>
              <Icon className={styles.sectorIcon} strokeWidth={1.5} aria-hidden="true" />
              <span className={styles.sectorName}>{s.name}</span>
              <span className={styles.sectorText}>{s.text}</span>
            </>
          );
          return (
            <li key={k} className={styles.sector} data-u-soft>
              {interactive ? (
                <button
                  type="button"
                  className={styles.sectorButton}
                  aria-pressed={current === i}
                  aria-label={`${s.name} — ${s.text}. ${s.action}`}
                  onPointerEnter={() => focusSector(store, i)}
                  onPointerLeave={() => focusSector(store, -1)}
                  onFocus={() => focusSector(store, i)}
                  onBlur={() => focusSector(store, -1)}
                  onClick={() => select(i)}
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

