"use client";

import { useEffect, useReducer, useRef, useState } from "react";

import { CALCULATOR_COPY } from "../../lib/calculator/copy";
import { loadCalculatorDraft, saveCalculatorDraft } from "../../lib/calculator/draft";
import { formatGel } from "../../lib/calculator/money";
import { calculatorReducer, createInitialCalculatorState } from "../../lib/calculator/state";
import type { CalculatorLocale } from "../../lib/calculator/types";
import { CalculatorHeader } from "./CalculatorHeader";
import { Progress } from "./Progress";
import { Summary } from "./Summary";
import styles from "./calculator.module.css";
import { ProjectStep } from "./steps/ProjectStep";
import { RoomsStep } from "./steps/RoomsStep";

export function CalculatorApp({ locale }: { locale: CalculatorLocale }) {
  const copy = CALCULATOR_COPY[locale];
  const [state, dispatch] = useReducer(calculatorReducer, undefined, () => createInitialCalculatorState());
  const [draftReady, setDraftReady] = useState(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const totalTetri = 0;
  const currentStep = state.currentStep;

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromHero = ["area", "city", "condition"].some((key) => params.has(key));
    if (fromHero) {
      dispatch({ type: "hydrate", state: createInitialCalculatorState(params) });
    } else {
      const draft = loadCalculatorDraft(window.localStorage);
      if (draft.status === "loaded") dispatch({ type: "hydrate", state: draft.state });
    }
    setDraftReady(true);
  }, []);

  useEffect(() => {
    if (draftReady) saveCalculatorDraft(window.localStorage, state);
  }, [draftReady, state]);

  const moveTo = (step: number) => {
    dispatch({ type: "step/set", step });
    requestAnimationFrame(() => stepHeading.current?.focus());
  };

  const stepContent = currentStep === 0
    ? <ProjectStep state={state} copy={copy} dispatch={dispatch} />
    : currentStep === 1
      ? <RoomsStep state={state} copy={copy} dispatch={dispatch} />
      : <p>{currentStep + 1} / {copy.steps.length}</p>;

  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#calculator-main">
        {copy.skip}
      </a>
      <CalculatorHeader locale={locale} homeLabel={copy.home} />
      <div className={styles.layout}>
        <Progress steps={copy.steps} current={currentStep} />
        <main id="calculator-main" className={styles.main}>
          <p className={styles.eyebrow}>{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
          <div className={styles.mobileProgress} aria-hidden="true">
            {String(currentStep + 1).padStart(2, "0")} / {String(copy.steps.length).padStart(2, "0")}
          </div>
          <section className={styles.workCard}>
            <h2 ref={stepHeading} tabIndex={-1}>
              {copy.steps[currentStep]}
            </h2>
            {stepContent}
          </section>
          <div className={styles.controls}>
            <button type="button" className={styles.secondaryButton} onClick={() => moveTo(currentStep - 1)} disabled={currentStep === 0}>
              {copy.actions.back}
            </button>
            {currentStep < copy.steps.length - 1 ? (
              <button type="button" className={styles.primaryButton} onClick={() => moveTo(currentStep + 1)}>
                {copy.actions.next}
              </button>
            ) : null}
          </div>
        </main>
        <Summary locale={locale} label={copy.summary.current} totalTetri={totalTetri} />
      </div>
      <div className={styles.mobileBar}>
        <span>{copy.summary.current}</span>
        <strong>{formatGel(totalTetri, locale)}</strong>
        {currentStep < copy.steps.length - 1 ? (
          <button type="button" onClick={() => moveTo(currentStep + 1)} aria-label={copy.actions.next}>
            {copy.actions.next}
          </button>
        ) : null}
      </div>
    </div>
  );
}
