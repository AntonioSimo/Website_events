import styles from "./Hero.module.css";

export function HeroScrollIndicator({ label }: { label: string }) {
  return (
    <p className={styles.cue}>
      <svg className={styles.cueArrow} viewBox="0 0 14 48" fill="none" aria-hidden="true">
        <path d="M7 0v46M1 40l6 6.5L13 40" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{label}</span>
    </p>
  );
}
