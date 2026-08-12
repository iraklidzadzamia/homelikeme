import { formatGel } from "../../lib/calculator/money";
import type { CalculatorLocale } from "../../lib/calculator/types";
import styles from "./calculator.module.css";

export function Summary({ locale, label, totalTetri }: { locale: CalculatorLocale; label: string; totalTetri: number }) {
  return (
    <aside className={styles.summary} aria-label={label}>
      <span>{label}</span>
      <strong aria-live="polite">{formatGel(totalTetri, locale)}</strong>
      <small>HOME LIKE ME / V1</small>
    </aside>
  );
}
