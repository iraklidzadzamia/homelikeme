"use client";

import { useState, type FormEvent } from "react";

import { CALCULATOR_COPY } from "../../lib/calculator/copy";
import { formatGel } from "../../lib/calculator/money";
import { createWhatsAppUrl, formatCategoryName, formatEstimateDate, formatReviewEntry, formatScopeName, formatUsd, formatWhatsAppMessage, getEstimatePerM2 } from "../../lib/calculator/outputs";
import type { EstimateSnapshot } from "../../lib/calculator/snapshot";
import type { CalculatorLocale, CatalogCategory } from "../../lib/calculator/types";
import type { EstimateCreatePayload } from "../../lib/server/estimate-api";
import { EstimateLines } from "./EstimateLines";
import { ShareActions } from "./ShareActions";
import styles from "./calculator.module.css";

export function EstimateResult({ snapshot, locale, sharePayload }: { snapshot: EstimateSnapshot; locale: CalculatorLocale; sharePayload?: EstimateCreatePayload }) {
  const copy = CALCULATOR_COPY[locale];
  const perM2 = getEstimatePerM2(snapshot);
  const [consultationOpen, setConsultationOpen] = useState(false);
  const requestConsultation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    if (!name || !phone) return;
    const message = [
      formatWhatsAppMessage(snapshot, locale, snapshot.calculationId === "local-preview" ? undefined : window.location.href),
      "",
      copy.consultation.subject,
      `${copy.consultation.name}: ${name}`,
      `${copy.consultation.phone}: ${phone}`,
    ].join("\n");
    window.open(createWhatsAppUrl(message), "_blank", "noopener,noreferrer");
  };

  return (
    <div className={styles.result}>
      <div className={styles.printHeader}>HOME LIKE ME</div>
      <section className={styles.resultHero}>
        <p>{copy.result.calculationDate}: {formatEstimateDate(snapshot.createdAt)}</p>
        <h3>{copy.title}</h3>
        <span>{copy.result.grandTotal}</span>
        <strong aria-label={copy.result.grandTotal}>{formatGel(snapshot.totalTetri, locale)}</strong>
        <div className={styles.resultUnitCosts}>
          <div>
            <span>{copy.result.gelPerM2}</span>
            <strong aria-label={copy.result.gelPerM2}>{formatGel(perM2.gelTetri, locale)}</strong>
          </div>
          {typeof perM2.usdCents === "number" ? (
            <div>
              <span>{copy.result.usdPerM2}</span>
              <strong aria-label={copy.result.usdPerM2}>{formatUsd(perM2.usdCents, true)}</strong>
            </div>
          ) : null}
        </div>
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

      {snapshot.lines.some((line) => line.category === "heating") ? (
        <p className={styles.heatingNote}>{copy.heating.boilerNote}</p>
      ) : null}

      <p className={styles.disclaimer}>{copy.result.preliminary}</p>
      <ShareActions snapshot={snapshot} locale={locale} copy={copy} sharePayload={sharePayload} onConsultation={() => setConsultationOpen(true)} />

      {consultationOpen ? (
        <form className={styles.consultationForm} onSubmit={requestConsultation}>
          <label className={styles.field}><span>{copy.consultation.name}</span><input name="name" autoComplete="name" required /></label>
          <label className={styles.field}><span>{copy.consultation.phone}</span><input name="phone" type="tel" autoComplete="tel" required /></label>
          <button className={styles.primaryButton} type="submit">{copy.consultation.send}</button>
        </form>
      ) : null}
    </div>
  );
}
