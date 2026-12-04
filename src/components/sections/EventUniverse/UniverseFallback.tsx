import { Briefcase, Disc3, Gem, Music } from "lucide-react";

import { cn } from "@/lib/utils";

const ICONS = [Gem, Music, Disc3, Briefcase];

/** Static stand-in (loading / no WebGL): the plinth seen from above with four worlds around a core. */
export function UniverseFallback({ hidden }: { hidden: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn("absolute inset-0 flex items-center justify-center transition-opacity duration-700 ease-brand", hidden && "opacity-0")}
    >
      <div className="relative aspect-[2/1] h-auto w-[min(92%,52rem)] [transform:perspective(900px)_rotateX(52deg)]">
        <div className="absolute inset-0 rounded-[50%] bg-prussian" />
        <div className="absolute inset-[3%_2%_6%] grid grid-cols-2 overflow-hidden rounded-[50%]">
          {["bg-ivory", "bg-sand", "bg-prussian", "bg-sand/70"].map((c, i) => {
            const Icon = ICONS[i];
            return (
              <div key={c} className={cn("flex items-center justify-center border border-ivory/60", c)}>
                <Icon className={cn("size-[22%]", i === 2 ? "text-coral" : "text-prussian")} strokeWidth={1.25} />
              </div>
            );
          })}
        </div>
        <div className="absolute left-1/2 top-1/2 size-[14%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[6px] border-prussian bg-ivory" />
        <div className="absolute left-1/2 top-1/2 size-[6%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-coral" />
      </div>
    </div>
  );
}
