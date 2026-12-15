import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";

import { ControlExperience } from "./ControlExperience";
import type { ControlCopy } from "./types";

/** Server entry for section 03: resolves copy and hands plain strings to the client. */
export async function ChaosControl() {
  const t = await getTranslations("Control");
  const seg = (k: string) => t.raw(k) as [string, string];

  const copy: ControlCopy = {
    headline: [seg("headline.line1"), seg("headline.line2")],
    supporting: t("supporting"),
    words: { from: t("words.from"), to: t("words.to") },
    sceneLabel: t("sceneLabel"),
    illustrative: t("illustrative"),
    replay: t("replay"),
  };

  // Fluid headline sizing per language (same method as sections 01–02).
  const lines = copy.headline.map((l) => l.join(" "));
  const segs = copy.headline.flat();
  const style = {
    "--c-line-chars": Math.max(...lines.map((l) => l.length)),
    "--c-seg-chars": Math.max(...segs.map((s) => s.length)),
  } as CSSProperties;

  return <ControlExperience copy={copy} style={style} />;
}
