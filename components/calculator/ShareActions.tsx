"use client";

import { useEffect, useState } from "react";

import { createWhatsAppUrl, formatWhatsAppMessage } from "../../lib/calculator/outputs";
import type { EstimateSnapshot } from "../../lib/calculator/snapshot";
import type { CalculatorCopy } from "../../lib/calculator/copy";
import type { CalculatorLocale } from "../../lib/calculator/types";
import type { EstimateCreatePayload } from "../../lib/server/estimate-api";
import styles from "./calculator.module.css";

export function ShareActions({
  snapshot,
  locale,
  copy,
  onConsultation,
  sharePayload,
}: {
  snapshot: EstimateSnapshot;
  locale: CalculatorLocale;
  copy: CalculatorCopy;
  onConsultation: () => void;
  sharePayload?: EstimateCreatePayload;
}) {
  const [shareUrl, setShareUrl] = useState("");
  const [shareStatus, setShareStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    if (snapshot.calculationId !== "local-preview") setShareUrl(window.location.href);
  }, [snapshot.calculationId]);

  const saveShare = async () => {
    if (!sharePayload || shareStatus === "saving") return;
    setShareStatus("saving");
    try {
      const response = await fetch("/api/estimates", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(sharePayload),
      });
      if (!response.ok) throw new Error("share_failed");
      const result = await response.json() as { url?: string };
      if (!result.url) throw new Error("share_failed");
      setShareUrl(result.url);
      setShareStatus("saved");
      await navigator.clipboard?.writeText(result.url).catch(() => undefined);
    } catch {
      setShareStatus("error");
    }
  };

  const whatsappUrl = createWhatsAppUrl(formatWhatsAppMessage(snapshot, locale, shareUrl || undefined));
  return (
    <div className={styles.shareArea}>
      <div className={styles.resultActions}>
      <button type="button" className={styles.secondaryButton} onClick={() => window.print()}>
        {copy.actions.print}
      </button>
      {sharePayload ? (
        <button type="button" className={styles.secondaryButton} onClick={saveShare} disabled={shareStatus === "saving"}>
          {copy.actions.share}
        </button>
      ) : null}
      <a className={styles.secondaryButton} href={whatsappUrl} target="_blank" rel="noreferrer">
        {copy.actions.whatsapp}
      </a>
      <button type="button" className={styles.primaryButton} onClick={onConsultation}>
        {copy.actions.consultation}
      </button>
      </div>
      {shareStatus === "saved" ? <p className={styles.shareStatus} role="status">{copy.publicEstimate.copied} {shareUrl}</p> : null}
      {shareStatus === "error" ? <p className={styles.shareError} role="alert">{copy.errors.share}</p> : null}
    </div>
  );
}
