"use client";

import { useEffect, useState } from "react";

import { CALCULATOR_COPY } from "../../lib/calculator/copy";
import { parseEstimateSnapshot, type EstimateSnapshot } from "../../lib/calculator/snapshot";
import type { CalculatorLocale } from "../../lib/calculator/types";
import { CalculatorHeader } from "./CalculatorHeader";
import { EstimateResult } from "./EstimateResult";
import styles from "./calculator.module.css";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; snapshot: EstimateSnapshot }
  | { status: "not-found" }
  | { status: "unavailable" };

export function PublicEstimate({ locale, estimateId }: { locale: CalculatorLocale; estimateId: string }) {
  const copy = CALCULATOR_COPY[locale];
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    fetch(`/api/estimates/${encodeURIComponent(estimateId)}`)
      .then(async (response) => {
        if (response.status === 404 || response.status === 400) return { status: "not-found" } as const;
        if (!response.ok) return { status: "unavailable" } as const;
        return { status: "ready", snapshot: parseEstimateSnapshot(JSON.stringify(await response.json())) } as const;
      })
      .then((next) => { if (active) setState(next); })
      .catch(() => { if (active) setState({ status: "unavailable" }); });
    return () => { active = false; };
  }, [estimateId]);

  return (
    <div className={styles.page}>
      <CalculatorHeader
        locale={locale}
        homeLabel={copy.home}
        alternateHrefs={{
          ka: `/estimate/${encodeURIComponent(estimateId)}`,
          en: `/en/estimate/${encodeURIComponent(estimateId)}`,
          ru: `/ru/estimate/${encodeURIComponent(estimateId)}`,
        }}
      />
      <main className={styles.publicEstimate}>
        {state.status === "loading" ? <p aria-live="polite">{copy.publicEstimate.loading}</p> : null}
        {state.status === "not-found" ? <p role="alert">{copy.publicEstimate.notFound}</p> : null}
        {state.status === "unavailable" ? <p role="alert">{copy.publicEstimate.unavailable}</p> : null}
        {state.status === "ready" ? <EstimateResult snapshot={state.snapshot} locale={locale} /> : null}
      </main>
    </div>
  );
}
