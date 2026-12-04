import { BRAND_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Temporary wordmark "BRAND." — the dot is the coral accent from the reference. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-baseline font-extrabold uppercase leading-none tracking-[-0.045em] text-prussian",
        className,
      )}
    >
      {BRAND_NAME}
      <span
        aria-hidden
        className="ml-[0.06em] inline-block size-[0.26em] translate-y-[0.02em] rounded-full bg-coral"
      />
      <span className="sr-only">.</span>
    </span>
  );
}
