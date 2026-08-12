import { formatGel } from "../../lib/calculator/money";
import type { CalculatorLocale } from "../../lib/calculator/types";
import styles from "./calculator.module.css";

export function Summary({
  locale,
  label,
  unresolvedLabel,
  unresolvedCount,
  totalTetri,
  savedLabel,
}: {
  locale: CalculatorLocale;
  label: string;
  unresolvedLabel: string;
  unresolvedCount: number;
  totalTetri: number;
  savedLabel?: string;
}) {
  return (
    <aside className={styles.summary} aria-label={label}>
      <span>{label}</span>
      <strong aria-live="polite">{formatGel(totalTetri, locale)}</strong>
      {unresolvedCount > 0 ? <em>{unresolvedLabel} · {unresolvedCount}</em> : null}
      <small>{savedLabel || "HOME LIKE ME / V1"}</small>
    </aside>
  );
}
