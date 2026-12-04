import { clamp, easeInOutCubic, lerp } from "./math";

/**
 * Tiny numeric keyframe system used by the 3D choreography.
 * Every key is placed on the shared hero progress axis (0 → 6, one unit per
 * stage transition). Missing props are carried forward from the previous key,
 * so each key only declares what changes.
 */
export type Easing = (t: number) => number;
export type KeyframeInput<T> = { at: number; ease?: Easing } & Partial<T>;
export type Keyframe<T> = { at: number; ease: Easing } & T;

export function defineKeyframes<T extends Record<string, number>>(
  base: T,
  input: KeyframeInput<T>[],
): Keyframe<T>[] {
  let prev: T = { ...base };
  return input
    .slice()
    .sort((a, b) => a.at - b.at)
    .map(({ at, ease, ...props }) => {
      prev = { ...prev, ...(props as unknown as Partial<T>) } as T;
      return { at, ease: ease ?? easeInOutCubic, ...prev };
    });
}

/** Samples keyframes at progress `p`, writing into `out` (no allocations). */
export function sampleKeyframes<T extends Record<string, number>>(
  keys: Keyframe<T>[],
  p: number,
  out: T,
): T {
  const n = keys.length;
  if (p <= keys[0].at) return Object.assign(out, strip(keys[0]));
  if (p >= keys[n - 1].at) return Object.assign(out, strip(keys[n - 1]));
  let i = 0;
  while (i < n - 2 && p > keys[i + 1].at) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const t = b.ease(clamp((p - a.at) / (b.at - a.at)));
  for (const k in out) {
    (out as Record<string, number>)[k] = lerp(
      (a as Record<string, number>)[k],
      (b as Record<string, number>)[k],
      t,
    );
  }
  return out;
}

function strip<T>(k: Keyframe<T>): T {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { at, ease, ...rest } = k;
  return rest as T;
}
