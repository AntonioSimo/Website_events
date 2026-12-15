import { cn } from "@/lib/utils";

/** Deterministic tilt per letter for the "broken" word. */
const TILT = [-9, 6, -4, 11, -7, 5, -12, 8, -5];
const SHIFT = [6, -10, 4, -6, 12, -4, 8, -8, 5];

/**
 * Static stand-in (loading / no WebGL): the dark half with the broken word,
 * the bright half with the aligned word — the same story in one frame.
 */
export function ControlFallback({ words, hidden }: { words: { from: string; to: string }; hidden: boolean }) {
  return (
    <div aria-hidden="true" className={cn("absolute inset-0 flex items-center justify-center transition-opacity duration-700 ease-brand", hidden && "opacity-0")}>
      <div className="grid h-full max-h-[34rem] w-full grid-rows-2 overflow-hidden landscape:grid-cols-2 landscape:grid-rows-1">
        <div className="relative flex items-center justify-center bg-[radial-gradient(80%_80%_at_40%_50%,var(--brand-prussian),color-mix(in_oklab,var(--brand-prussian)_70%,black))]">
          <span className="flex text-[clamp(2.4rem,9vw,7rem)] font-extrabold tracking-[-0.04em] text-[color-mix(in_oklab,var(--brand-prussian)_40%,var(--brand-ivory))]">
            {[...words.from].map((ch, i) => (
              <span key={i} className="inline-block" style={{ transform: `translateY(${SHIFT[i % SHIFT.length]}%) rotate(${TILT[i % TILT.length]}deg)` }}>
                {ch}
              </span>
            ))}
          </span>
          <span className="absolute right-[12%] top-[22%] size-3 rounded-full bg-coral" />
        </div>
        <div className="relative flex items-center justify-center bg-[linear-gradient(180deg,var(--brand-ivory),color-mix(in_oklab,var(--brand-sand)_55%,var(--brand-ivory)))]">
          <span className="text-[clamp(2.4rem,9vw,7rem)] font-extrabold tracking-[-0.04em] text-prussian">{words.to}</span>
          <span className="absolute bottom-[18%] left-1/2 h-2 w-[60%] -translate-x-1/2 rounded-full bg-coral/80" />
        </div>
      </div>
    </div>
  );
}
