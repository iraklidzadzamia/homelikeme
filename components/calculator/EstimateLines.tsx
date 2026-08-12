import type { EstimateSnapshot } from "../../lib/calculator/snapshot";
import { formatLineMath, formatScopeName } from "../../lib/calculator/outputs";
import type { CalculatorLocale } from "../../lib/calculator/types";
import styles from "./calculator.module.css";

export function EstimateLines({ snapshot, locale }: { snapshot: EstimateSnapshot; locale: CalculatorLocale }) {
  return (
    <div className={styles.estimateLines}>
      {snapshot.lines.map((line) => (
        <article className={styles.estimateLine} key={`${line.scopeId}:${line.itemId}`}>
          <div>
            <small>{formatScopeName(snapshot, line.scopeId, locale)}</small>
            <strong>{line.label[locale]}</strong>
            {line.variant[locale] ? <span>{line.variant[locale]}</span> : null}
          </div>
          <p>{formatLineMath(line, locale)}</p>
        </article>
      ))}
    </div>
  );
}
