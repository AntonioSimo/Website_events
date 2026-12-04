import { palette } from "@/lib/tokens";
import styles from "./Hero.module.css";
import type { HeroCopy } from "./types";

/** Headline colour treatment from the approved design: blue / coral / blue. */
const LINE_COLORS = [palette.prussian, palette.coral, palette.prussian];

export function HeroHeadline({ copy }: { copy: HeroCopy }) {
  return (
    <div className={styles.headlineArea}>
      <h1 id="hero-title" className={styles.headline}>
        {copy.headline.map((line, i) => (
          <span key={i} className={styles.line} style={{ color: LINE_COLORS[i] }}>
            {line}
          </span>
        ))}
      </h1>
    </div>
  );
}

export function HeroCopyBlock({ copy }: { copy: HeroCopy }) {
  return (
    <div className={styles.copyArea}>
      <p className={styles.copy}>{copy.supporting}</p>
    </div>
  );
}
