import { Disc3, Gem, Music, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

const WORLDS = [
  { Icon: Gem, top: "bg-ivory", icon: "text-prussian", lift: "translate-y-[6%]" },
  { Icon: Music, top: "bg-sand", icon: "text-coral", lift: "-translate-y-[10%]" },
  { Icon: Disc3, top: "bg-prussian", icon: "text-coral", lift: "-translate-y-[4%]" },
  { Icon: Sparkles, top: "bg-ivory", icon: "text-prussian", lift: "translate-y-[8%]" },
];

/**
 * Static stand-in (loading / no WebGL): four floating platforms in the same
 * order as the installation — a row in landscape, two levels in portrait.
 */
export function UniverseFallback({ hidden }: { hidden: boolean }) {
  return (
    <div aria-hidden="true" className={cn("absolute inset-0 flex items-center justify-center px-[6%] transition-opacity duration-700 ease-brand", hidden && "opacity-0")}>
      <div className="grid w-full max-w-[72rem] grid-cols-2 gap-x-[4%] gap-y-[10%] landscape:grid-cols-4">
        {WORLDS.map(({ Icon, top, icon, lift }, i) => (
          <div key={i} className={cn("relative flex aspect-[2/1] items-center justify-center", lift)}>
            <div className="absolute inset-x-[8%] bottom-[-18%] h-[30%] rounded-[50%] bg-prussian/10 blur-md" />
            <div className="absolute inset-0 rounded-[50%] border-b-[10px] border-sand shadow-[inset_0_-2px_0_var(--brand-coral)]">
              <div className={cn("h-full w-full rounded-[50%]", top)} />
            </div>
            <Icon className={cn("relative size-[32%]", icon)} strokeWidth={1.25} />
          </div>
        ))}
      </div>
    </div>
  );
}
