"use client";

import { useSyncExternalStore } from "react";

/** True on touch-first devices with a narrow viewport (phones). */
const QUERY = "(pointer: coarse) and (max-width: 767px)";

export function useIsMobile() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(QUERY);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
