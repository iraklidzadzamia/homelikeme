"use client";

import { useState, type FormEvent } from "react";

import { createWhatsAppUrl, formatPdfWhatsAppMessage, formatWhatsAppMessage } from "../../lib/calculator/outputs";
import type { EstimateSnapshot } from "../../lib/calculator/snapshot";
import type { CalculatorCopy } from "../../lib/calculator/copy";
import type { CalculatorLocale } from "../../lib/calculator/types";
import type { EstimateCreatePayload } from "../../lib/server/estimate-api";
import styles from "./calculator.module.css";

export function ShareActions({
  snapshot,
  locale,
  copy,
  sharePayload,
}: {
  snapshot: EstimateSnapshot;
  locale: CalculatorLocale;
  copy: CalculatorCopy;
  sharePayload?: EstimateCreatePayload;
}) {
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<"idle" | "saving" | "error">("idle");

  const whatsappUrl = createWhatsAppUrl(formatWhatsAppMessage(snapshot, locale));

  const createPdfHandoff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sharePayload || pdfStatus === "saving") return;
    const form = new FormData(event.currentTarget);
    const customerName = String(form.get("customerName") || "").trim();
    const propertyAddress = String(form.get("propertyAddress") || "").trim();
    if (!customerName || !propertyAddress) return;
    const popup = window.open("about:blank", "_blank");
    setPdfStatus("saving");
    try {
      const response = await fetch("/api/estimate-pdfs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ estimate: sharePayload, customerName, propertyAddress }),
      });
      if (!response.ok) throw new Error("pdf_failed");
      const result = await response.json() as { url?: string; expiresAt?: string };
      if (!result.url || !result.expiresAt) throw new Error("pdf_failed");
      const target = createWhatsAppUrl(formatPdfWhatsAppMessage({
        locale,
        customerName,
        propertyAddress,
        pdfUrl: result.url,
        expiresAt: result.expiresAt,
      }));
      if (popup) popup.location.replace(target);
      else window.open(target, "_blank", "noopener,noreferrer");
      setPdfStatus("idle");
    } catch {
      popup?.close();
      setPdfStatus("error");
    }
  };

  return (
    <div className={styles.shareArea}>
      <div className={styles.resultActions}>
      <button type="button" className={styles.secondaryButton} onClick={() => window.print()}>
        {copy.actions.print}
      </button>
      {sharePayload ? (
        <button type="button" className={styles.primaryButton} onClick={() => setHandoffOpen((open) => !open)}>
          {copy.actions.whatsapp}
        </button>
      ) : (
        <a className={styles.primaryButton} href={whatsappUrl} target="_blank" rel="noreferrer">
          {copy.actions.whatsapp}
        </a>
      )}
      </div>
      {handoffOpen && sharePayload ? (
        <form className={styles.consultationForm} onSubmit={createPdfHandoff}>
          <p>{copy.consultation.helper}</p>
          <label className={styles.field}>
            <span>{copy.consultation.name}</span>
            <input name="customerName" autoComplete="name" required />
          </label>
          <label className={styles.field}>
            <span>{copy.consultation.address}</span>
            <input name="propertyAddress" autoComplete="street-address" required />
          </label>
          <button className={styles.primaryButton} type="submit" disabled={pdfStatus === "saving"}>
            {pdfStatus === "saving" ? copy.consultation.creating : copy.consultation.send}
          </button>
          <small className={styles.pdfPrivacy}>{copy.consultation.privacy}</small>
        </form>
      ) : null}
      {pdfStatus === "error" ? <p className={styles.shareError} role="alert">{copy.errors.pdf}</p> : null}
    </div>
  );
}
