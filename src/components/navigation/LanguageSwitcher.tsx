"use client";

import { useLocale, useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("Navigation");

  return (
    <nav aria-label={t("languageLabel")}>
      <ul className="flex items-center">
        {routing.locales.map((l) => {
          const active = l === locale;
          return (
            <li key={l}>
              <Link
                href={pathname}
                locale={l}
                hrefLang={l}
                lang={l}
                aria-current={active ? "true" : undefined}
                aria-label={t(`languages.${l}`)}
                className={cn(
                  "group relative flex h-11 min-w-10 items-center justify-center px-1.5 text-[clamp(0.8125rem,0.62rem+0.3vw,1.1rem)] font-semibold tracking-[0.08em] transition-colors duration-300 sm:min-w-11",
                  active ? "text-prussian" : "text-muted hover:text-prussian",
                )}
              >
                {l.toUpperCase()}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-2 bottom-2 h-[2px] origin-left bg-coral transition-transform duration-500 ease-brand",
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
