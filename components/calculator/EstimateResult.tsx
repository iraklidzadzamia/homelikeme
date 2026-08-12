"use client";

import { useState } from "react";

import { CALCULATOR_COPY } from "../../lib/calculator/copy";
import { formatGel } from "../../lib/calculator/money";
import { formatCategoryName, formatReviewEntry, formatScopeName } from "../../lib/calculator/outputs";
import type { EstimateSnapshot } from "../../lib/calculator/snapshot";
import type { CalculatorLocale, CatalogCategory } from "../../lib/calculator/types";
import type { EstimateCreatePayload } from "../../lib/server/estimate-api";
import { EstimateLines } from "./EstimateLines";
import { ShareActions } from "./ShareActions";
import styles from "./calculator.module.css";

export function EstimateResult({ snapshot, locale, sharePayload }: { snapshot: EstimateSnapshot; locale: CalculatorLocale; sharePayload?: EstimateCreatePayload }) {
  const copy = CALCULATOR_COPY[locale];
  const [consultationOpen, setConsultationOpen] = useState(false);

  return (
    <div className={styles.result}>
      <div className={styles.printHeader}>HOME LIKE ME</div>
      <section className={styles.resultHero}>
        <p>{copy.result.calculationDate}: {snapshot.createdAt.slice(0, 10)}</p>
        <h3>{copy.title}</h3>
        <span>{copy.result.grandTotal}</span>
        <strong aria-label={copy.result.grandTotal}>{formatGel(snapshot.totalTetri, locale)}</strong>
      </section>

      <div className={styles.breakdowns}>
        <section>
          <h4>{copy.result.byRoom}</h4>
          <dl>
            {Object.entries(snapshot.scopeSubtotals).map(([scopeId, total]) => (
              <div key={scopeId}><dt>{formatScopeName(snapshot, scopeId, locale)}</dt><dd>{formatGel(total, locale)}</dd></div>
            ))}
          </dl>
        </section>
        <section>
          <h4>{copy.result.byCategory}</h4>
          <dl>
            {Object.entries(snapshot.categorySubtotals).map(([category, total]) => (
              <div key={category}><dt>{formatCategoryName(category as CatalogCategory, locale)}</dt><dd>{formatGel(total, locale)}</dd></div>
            ))}
          </dl>
        </section>
      </div>

      <section className={styles.resultSection}>
        <h4>{copy.result.details}</h4>
        <EstimateLines snapshot={snapshot} locale={locale} />
      </section>

      {snapshot.exchangeRate ? (
        <p className={styles.resultRate}>
          {copy.rate.label}: 1 USD = {snapshot.exchangeRate.gelPerUsd} GEL · {snapshot.exchangeRate.validFor} · {snapshot.exchangeRate.source}
        </p>
      ) : null}

      {snapshot.needsReview.length > 0 ? (
        <section className={styles.reviewSection}>
          <h4>{copy.summary.unresolved}</h4>
          <ul>{snapshot.needsReview.map((entry, index) => <li key={`${entry.scopeId}:${entry.code}:${index}`}>{formatReviewEntry(entry, snapshot, locale)}</li>)}</ul>
        </section>
      ) : null}

      <p className={styles.disclaimer}>{copy.result.preliminary}</p>
      <ShareActions snapshot={snapshot} locale={locale} copy={copy} sharePayload={sharePayload} onConsultation={() => setConsultationOpen(true)} />

      {consultationOpen ? (
        <form className={styles.consultationForm} onSubmit={(event) => event.preventDefault()}>
          <label className={styles.field}><span>{copy.consultation.name}</span><input name="name" autoComplete="name" /></label>
          <label className={styles.field}><span>{copy.consultation.phone}</span><input name="phone" type="tel" autoComplete="tel" /></label>
          <button className={styles.primaryButton} type="submit">{copy.consultation.send}</button>
        </form>
      ) : null}
    </div>
  );
}
