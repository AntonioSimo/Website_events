import { getTranslations } from "next-intl/server";

import { Wordmark } from "@/components/brand/Wordmark";
import { LanguageSwitcher } from "@/components/navigation/LanguageSwitcher";
import { MainNavigation } from "@/components/navigation/MainNavigation";
import { HeaderShell } from "./HeaderShell";
import { Link } from "@/i18n/navigation";
import { BRAND_NAME } from "@/lib/constants";

export async function Header() {
  const t = await getTranslations("Navigation");

  return (
    <HeaderShell>
      <a
        href="#content"
        className="pointer-events-auto sr-only rounded bg-prussian px-4 py-2 text-ivory focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
      >
        {t("skipToContent")}
      </a>
      <div
        className="flex h-[var(--header-h)] items-center justify-between"
        style={{
          paddingLeft: "calc(var(--gutter) + var(--safe-left))",
          paddingRight: "calc(var(--gutter) + var(--safe-right))",
        }}
      >
        <Link
          href="/"
          aria-label={t("homeLabel", { brand: BRAND_NAME })}
          className="pointer-events-auto -m-2 p-2"
        >
          <Wordmark className="text-[clamp(1.35rem,1.05rem+1.1vw,2.25rem)]" />
        </Link>
        <div className="pointer-events-auto flex items-center gap-[clamp(0.5rem,1.6vw,2.25rem)]">
          <LanguageSwitcher />
          <MainNavigation />
        </div>
      </div>
    </HeaderShell>
  );
}
