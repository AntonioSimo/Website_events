"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const ITEMS = ["widget", "website", "bundle", "contact"] as const;

/**
 * Menu button + overlay. Destination pages do not exist yet, so items are
 * rendered as clearly-marked placeholders (no dead links).
 */
export function MainNavigation() {
  const t = useTranslations("Navigation");
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>("button, a[href]");
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("button")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t("menuOpen")}
        onClick={() => setOpen(true)}
        className="group -mr-2 flex size-11 flex-col items-end justify-center gap-[7px] p-2"
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            aria-hidden
            className={cn(
              "block h-[2px] bg-prussian transition-[width] duration-500 ease-brand",
              i === 1 ? "w-[30px] group-hover:w-[22px]" : "w-[30px]",
            )}
          />
        ))}
      </button>

      <div
        ref={panelRef}
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-label={t("menuTitle")}
        hidden={!open}
        className="fixed inset-0 z-[60] bg-prussian text-ivory"
        style={{
          paddingTop: "var(--safe-top)",
          paddingBottom: "var(--safe-bottom)",
        }}
      >
        <div
          className="flex h-[var(--header-h)] items-center justify-end"
          style={{ paddingRight: "calc(var(--gutter) + var(--safe-right))" }}
        >
          <button
            type="button"
            onClick={close}
            aria-label={t("menuClose")}
            className="relative -mr-2 size-11"
          >
            <span aria-hidden className="absolute left-1/2 top-1/2 h-[2px] w-7 -translate-x-1/2 rotate-45 bg-ivory" />
            <span aria-hidden className="absolute left-1/2 top-1/2 h-[2px] w-7 -translate-x-1/2 -rotate-45 bg-ivory" />
          </button>
        </div>
        <div
          className="flex flex-col gap-8"
          style={{ paddingLeft: "calc(var(--gutter) + var(--safe-left))", paddingRight: "var(--gutter)" }}
        >
          <ul className="flex flex-col gap-2">
            {ITEMS.map((key, i) => (
              <li
                key={key}
                className="flex items-baseline gap-4 text-[clamp(2rem,1.2rem+4vw,4.5rem)] font-extrabold uppercase leading-[1.05] tracking-[-0.04em]"
              >
                <span className="text-sm font-semibold tracking-[0.12em] text-coral">
                  0{i + 1}
                </span>
                <span aria-disabled="true" className="opacity-90">
                  {t(`menuItems.${key}`)}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-sm tracking-[0.08em] text-sand">{t("menuNote")}</p>
        </div>
      </div>
    </>
  );
}
