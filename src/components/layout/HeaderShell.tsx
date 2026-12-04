"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Header surface: fully transparent over the hero (approved look); once the
 * visitor scrolls past it, an ivory veil keeps navigation legible over the
 * following sections.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [veil, setVeil] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      setVeil(window.scrollY > window.innerHeight * 0.82);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <header
      data-veil={veil}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-500 ease-brand data-[veil=true]:bg-ivory/85 data-[veil=true]:shadow-[0_1px_0_var(--brand-line)] data-[veil=true]:backdrop-blur-md"
      style={{ paddingTop: "var(--safe-top)" }}
    >
      {children}
    </header>
  );
}
