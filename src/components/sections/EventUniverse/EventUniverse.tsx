import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";

import { SECTOR_KEYS } from "@/three/universe/layout";
import type { UniverseCopy } from "./types";
import { UniverseExperience } from "./UniverseExperience";

/** Server entry for section 02: resolves copy and hands plain strings to the client. */
export async function EventUniverse() {
  const t = await getTranslations("Universe");
  const seg = (k: string) => t.raw(k) as [string, string];

  const copy: UniverseCopy = {
    eyebrow: t("eyebrow"),
    headline: [seg("headline.line1"), seg("headline.line2")],
    subtitle: t("subtitle"),
    sceneLabel: t("sceneLabel"),
    illustrative: t("illustrative"),
    sectorsLabel: t("sectorsLabel"),
    sectors: Object.fromEntries(
      SECTOR_KEYS.map((k) => {
        const name = t(`sectors.${k}.name`);
        return [k, { name, text: t(`sectors.${k}.text`), action: t("showSector", { name }) }];
      }),
    ) as UniverseCopy["sectors"],
  };

  // Fluid headline sizing per language: longest full line (landscape) / longest segment (portrait).
  const lines = copy.headline.map((l) => l.join(" "));
  const segs = copy.headline.flat();
  const style = {
    "--u-line-chars": Math.max(...lines.map((l) => l.length)),
    "--u-seg-chars": Math.max(...segs.map((s) => s.length)),
  } as CSSProperties;

  return <UniverseExperience copy={copy} style={style} />;
}
