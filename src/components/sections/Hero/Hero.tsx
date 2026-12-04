import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";

import { HeroExperience } from "./HeroExperience";
import type { HeroCopy } from "./types";

/** Server entry: resolves translations and hands plain strings to the client experience. */
export async function Hero() {
  const t = await getTranslations("Hero");

  const copy: HeroCopy = {
    headline: [t("headline.line1"), t("headline.line2"), t("headline.line3")],
    supporting: t("supporting"),
    scroll: t("scroll"),
    sceneLabel: t("sceneLabel"),
    illustrative: t("illustrative"),
  };

  // Longest line drives the fluid headline size (works for every language).
  const style = {
    "--hl-chars": Math.max(...copy.headline.map((l) => l.length)),
  } as CSSProperties;

  return <HeroExperience copy={copy} style={style} />;
}
