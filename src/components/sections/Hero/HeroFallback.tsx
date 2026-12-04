"use client";

import { CalendarDays, Headphones, IdCard, LayoutDashboard, Ticket, Wine } from "lucide-react";
import { useEffect, useState } from "react";

import { gsap } from "@/animations/core/motion";
import { HERO_STAGE_COUNT, type HeroProgress } from "@/animations/hero/heroProgress";
import { cn } from "@/lib/utils";

const ICONS = [null, Ticket, IdCard, Headphones, Wine, CalendarDays, LayoutDashboard] as const;

/**
 * Static visual shown (a) while the 3D scene loads and (b) permanently when
 * WebGL is unavailable. Stage 01 is a CSS-built poster echoing the 3D one;
 * later stages show a large editorial icon so the story still reads.
 */
export function HeroFallback({ store, hidden }: { store: HeroProgress; hidden: boolean }) {
  const [stage, setStage] = useState(0);

  // Follow the autoplay story only while the fallback is actually shown.
  useEffect(() => {
    if (hidden) return;
    const tick = () => {
      const s = Math.round(store.value) % HERO_STAGE_COUNT;
      setStage((prev) => (prev === s ? prev : s));
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [store, hidden]);

  const Icon = ICONS[stage] ?? null;
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-0 flex items-center justify-center transition-opacity duration-700 ease-brand",
        hidden && "pointer-events-none opacity-0",
      )}
    >
      {Icon ? (
        <div className="relative flex aspect-square h-[min(62%,26rem)] items-center justify-center rounded-full bg-sand/60">
          <div className="absolute inset-[12%] rounded-full bg-ivory" />
          <Icon className="relative size-[42%] text-prussian" strokeWidth={1.25} />
          <span className="absolute right-[8%] top-[8%] size-[16%] rounded-full bg-coral" />
        </div>
      ) : (
        <div
          className="relative aspect-[5/7] h-[min(78%,40rem)] max-w-[80%] -rotate-6 overflow-hidden bg-prussian shadow-[0_40px_60px_-30px_color-mix(in_oklab,var(--brand-prussian)_55%,transparent)]"
          style={{ transform: "perspective(900px) rotateY(-14deg) rotateZ(-6deg)" }}
        >
          <div className="absolute -right-[18%] top-[8%] aspect-square w-[72%] rounded-full bg-coral" />
          <div className="absolute -left-[12%] top-[48%] aspect-square w-[52%] rounded-full bg-coral/80" />
          <div className="absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-coral/90 to-transparent" />
          <div className="relative flex h-full flex-col p-[8%] font-display leading-[0.86] text-ivory">
            <span className="text-[clamp(0.6rem,2.2cqw,1rem)] text-coral" style={{ fontSize: "min(2.6vw, 1.2rem)" }}>
              LIVE • 14.06.2027
            </span>
            <span className="mt-[18%]" style={{ fontSize: "min(9vw, 6rem)" }}>
              MUSIC
            </span>
            <span style={{ fontSize: "min(7.6vw, 5rem)" }}>FESTIVAL</span>
          </div>
        </div>
      )}
    </div>
  );
}
