import type { CalculatorLocale } from "../../lib/calculator/types";
import styles from "./calculator.module.css";

const homePaths: Record<CalculatorLocale, string> = { ka: "/", en: "/en/", ru: "/ru/" };
const calculatorPaths: Record<CalculatorLocale, string> = { ka: "/calculator", en: "/en/calculator", ru: "/ru/calculator" };
const languageLabels: Record<CalculatorLocale, string> = { ka: "ქარ", en: "EN", ru: "РУ" };

export function CalculatorHeader({ locale, homeLabel, alternateHrefs }: { locale: CalculatorLocale; homeLabel: string; alternateHrefs?: Partial<Record<CalculatorLocale, string>> }) {
  const homeHref = homePaths[locale];
  const paths = alternateHrefs ?? calculatorPaths;

  return (
    <header className={styles.header}>
      <a className={styles.brand} href={homeHref} aria-label="Home Like Me">
        HOME <i aria-hidden="true" /> LIKE ME
      </a>
      <nav className={styles.headerNav} aria-label={homeLabel}>
        <a href={homeHref}>{homeLabel}</a>
        {(Object.keys(languageLabels) as CalculatorLocale[]).filter((candidate) => candidate !== locale).map((candidate) => (
          <a key={candidate} className={styles.language} href={paths[candidate]!} hrefLang={candidate}>
            {languageLabels[candidate]}
          </a>
        ))}
      </nav>
    </header>
  );
}
