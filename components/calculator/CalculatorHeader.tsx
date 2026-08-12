import type { CalculatorLocale } from "../../lib/calculator/types";
import styles from "./calculator.module.css";

export function CalculatorHeader({ locale, homeLabel, alternateHref }: { locale: CalculatorLocale; homeLabel: string; alternateHref?: string }) {
  const homeHref = locale === "en" ? "/en/" : "/";
  const languageHref = alternateHref ?? (locale === "en" ? "/calculator" : "/en/calculator");

  return (
    <header className={styles.header}>
      <a className={styles.brand} href={homeHref} aria-label="Home Like Me">
        HOME <i aria-hidden="true" /> LIKE ME
      </a>
      <nav className={styles.headerNav} aria-label={homeLabel}>
        <a href={homeHref}>{homeLabel}</a>
        <a className={styles.language} href={languageHref} hrefLang={locale === "en" ? "ka" : "en"}>
          {locale === "en" ? "ქარ" : "EN"}
        </a>
      </nav>
    </header>
  );
}
