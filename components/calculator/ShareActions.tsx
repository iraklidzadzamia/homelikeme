"use client";

import { createWhatsAppUrl, formatWhatsAppMessage } from "../../lib/calculator/outputs";
import type { EstimateSnapshot } from "../../lib/calculator/snapshot";
import type { CalculatorCopy } from "../../lib/calculator/copy";
import type { CalculatorLocale } from "../../lib/calculator/types";
import styles from "./calculator.module.css";

export function ShareActions({
  snapshot,
  locale,
  copy,
  onConsultation,
}: {
  snapshot: EstimateSnapshot;
  locale: CalculatorLocale;
  copy: CalculatorCopy;
  onConsultation: () => void;
}) {
  const whatsappUrl = createWhatsAppUrl(formatWhatsAppMessage(snapshot, locale));
  return (
    <div className={styles.resultActions}>
      <button type="button" className={styles.secondaryButton} onClick={() => window.print()}>
        {copy.actions.print}
      </button>
      <a className={styles.secondaryButton} href={whatsappUrl} target="_blank" rel="noreferrer">
        {copy.actions.whatsapp}
      </a>
      <button type="button" className={styles.primaryButton} onClick={onConsultation}>
        {copy.actions.consultation}
      </button>
    </div>
  );
}
