"use client";

import { useEffect, useMemo, useReducer, useRef, useState } from "react";

import { CALCULATOR_COPY } from "../../lib/calculator/copy";
import { clearCalculatorDraft, loadCalculatorDraft, saveCalculatorDraft } from "../../lib/calculator/draft";
import { formatGel, parseQuantity } from "../../lib/calculator/money";
import { deriveHeatingSelection, isHeatingItemId, isTowelRailItemId } from "../../lib/calculator/heating";
import { formatRoomDisplayName } from "../../lib/calculator/rooms";
import { calculatorReducer, createInitialCalculatorState, dependencyContextForState, getDraftTotalTetri } from "../../lib/calculator/state";
import { createEstimateSnapshot } from "../../lib/calculator/snapshot";
import { validateRoomCeilingAllocation } from "../../lib/calculator/validation";
import { GOOGLE_ADS_CONVERSION_LABELS, trackGoogleAdsConversion } from "../../lib/ads/google-ads";
import type { CalculatorLocale } from "../../lib/calculator/types";
import { CalculatorHeader } from "./CalculatorHeader";
import { Progress } from "./Progress";
import { Summary } from "./Summary";
import styles from "./calculator.module.css";
import { ProjectStep } from "./steps/ProjectStep";
import { RoomsStep } from "./steps/RoomsStep";
import { SurfacesStep } from "./steps/SurfacesStep";
import { CeilingsStep } from "./steps/CeilingsStep";
import { PlumbingStep } from "./steps/PlumbingStep";
import { ElectricalStep } from "./steps/ElectricalStep";
import { DoorsDecorStep } from "./steps/DoorsDecorStep";
import { EstimateResult } from "./EstimateResult";
import { HeatingStep } from "./steps/HeatingStep";

export function CalculatorApp({ locale }: { locale: CalculatorLocale }) {
  const copy = CALCULATOR_COPY[locale];
  const [state, dispatch] = useReducer(calculatorReducer, undefined, () => createInitialCalculatorState());
  const [draftReady, setDraftReady] = useState(false);
  const [draftNotice, setDraftNotice] = useState("");
  const [areaError, setAreaError] = useState("");
  const [ceilingError, setCeilingError] = useState("");
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const errorSummary = useRef<HTMLDivElement>(null);
  const resultIdentity = useRef({ calculationId: "local-preview", createdAt: new Date().toISOString() });
  const calculatorLandingTracked = useRef(false);
  const firstStepTracked = useRef(false);
  const resultTracked = useRef(false);
  const totalTetri = getDraftTotalTetri(state);
  const currentStep = state.currentStep;
  const resultSnapshot = useMemo(() => {
    if (currentStep !== copy.steps.length - 1) return undefined;
    try {
      return createEstimateSnapshot({
        ...resultIdentity.current,
        locale,
        project: state.project,
        rooms: state.rooms,
        selections: state.selections,
        needsReview: state.needsReview,
        dependencyContext: dependencyContextForState(state),
        exchangeRate: state.exchangeRate,
      });
    } catch {
      return undefined;
    }
  }, [copy.steps.length, currentStep, locale, state.project, state.rooms, state.selections, state.needsReview, state.exchangeRate, state.existingPlumbingPoints]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (calculatorLandingTracked.current) return;
    trackGoogleAdsConversion(GOOGLE_ADS_CONVERSION_LABELS.calculatorLanding);
    calculatorLandingTracked.current = true;
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromHero = ["area", "city", "condition"].some((key) => params.has(key));
    if (fromHero) {
      dispatch({ type: "hydrate", state: createInitialCalculatorState(params) });
      window.history.replaceState(null, "", window.location.pathname);
    } else {
      const draft = loadCalculatorDraft(window.localStorage);
      if (draft.status === "loaded") dispatch({ type: "hydrate", state: draft.state });
      else if (draft.status === "invalid" || draft.status === "incompatible") {
        clearCalculatorDraft(window.localStorage);
        setDraftNotice(copy.errors.draftReset);
      }
    }
    setDraftReady(true);
  }, [copy.errors.draftReset]);

  useEffect(() => {
    if (!draftReady) return;
    try {
      saveCalculatorDraft(window.localStorage, state);
    } catch {
      setDraftNotice(copy.errors.draftSave);
    }
  }, [copy.errors.draftSave, draftReady, state]);

  useEffect(() => {
    let active = true;
    dispatch({ type: "rate/loading" });
    fetch("/api/exchange-rate")
      .then(async (response) => {
        if (!response.ok) throw new Error("official_exchange_rate_unavailable");
        return response.json();
      })
      .then((rate) => {
        if (active) dispatch({ type: "rate/success", rate });
      })
      .catch(() => {
        if (active) dispatch({ type: "rate/error" });
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (areaError || ceilingError) errorSummary.current?.focus();
  }, [areaError, ceilingError]);

  useEffect(() => {
    if (!areaError) return;
    try {
      if (parseQuantity(state.project.area) > 0) setAreaError("");
    } catch {
      // Keep the linked validation message visible until the value is valid.
    }
  }, [areaError, state.project.area]);

  const moveTo = (step: number) => {
    if (currentStep === 0 && step === 1 && !firstStepTracked.current) {
      trackGoogleAdsConversion(GOOGLE_ADS_CONVERSION_LABELS.calculatorFirstStep);
      firstStepTracked.current = true;
    }
    if (currentStep < copy.steps.length - 1 && step === copy.steps.length - 1 && !resultTracked.current) {
      trackGoogleAdsConversion(GOOGLE_ADS_CONVERSION_LABELS.calculatorResult);
      resultTracked.current = true;
    }
    setCeilingError("");
    dispatch({ type: "step/set", step });
    requestAnimationFrame(() => stepHeading.current?.focus());
  };

  const advance = () => {
    if (currentStep === 0) {
      try {
        if (parseQuantity(state.project.area) <= 0) throw new RangeError("invalid_area");
      } catch {
        setAreaError(copy.errors.area);
        return;
      }
    }
    if (currentStep === 3) {
      for (const room of state.rooms) {
        const validation = validateRoomCeilingAllocation({ room, selections: state.selections });
        if (!validation.valid || validation.exceeded) {
          const template = !validation.valid && validation.code === "ceiling_area_required"
            ? copy.errors.ceilingAreaRequired
            : copy.errors.ceilingAreaExceeded;
          setCeilingError(template.replace("{room}", formatRoomDisplayName(state.rooms, room.id, locale)));
          return;
        }
      }
    }
    if (currentStep === 4) {
      const invalid = state.selections.find((selection) => {
        if (!isHeatingItemId(selection.itemId)) return false;
        const room = state.rooms.find((candidate) => candidate.id === selection.scopeId);
        try {
          deriveHeatingSelection(
            selection.itemId,
            room?.floorArea ?? "",
            selection.itemId === "HT-006" || isTowelRailItemId(selection.itemId) ? selection.quantity : undefined,
          );
          return false;
        } catch {
          return true;
        }
      });
      if (invalid) {
        const safeRoomId = invalid.scopeId.replace(/[^a-zA-Z0-9_-]/g, "-");
        requestAnimationFrame(() => document.getElementById(`heating-${safeRoomId}-${invalid.itemId}-error`)?.focus());
        return;
      }
    }
    setAreaError("");
    setCeilingError("");
    moveTo(currentStep + 1);
  };

  const workStepProps = { state, locale, copy, dispatch };
  const stepContent = currentStep === 0
    ? <ProjectStep state={state} copy={copy} dispatch={dispatch} areaError={areaError} />
    : currentStep === 1
      ? <RoomsStep state={state} locale={locale} copy={copy} dispatch={dispatch} />
      : currentStep === 2
        ? <SurfacesStep {...workStepProps} />
        : currentStep === 3
          ? <CeilingsStep {...workStepProps} />
          : currentStep === 4
            ? <HeatingStep {...workStepProps} />
            : currentStep === 5
              ? <PlumbingStep {...workStepProps} />
              : currentStep === 6
                ? <ElectricalStep {...workStepProps} />
                : currentStep === 7
                  ? <DoorsDecorStep {...workStepProps} />
                  : resultSnapshot
                  ? <EstimateResult
                      snapshot={resultSnapshot}
                      locale={locale}
                      sharePayload={{
                        locale,
                        project: state.project,
                        rooms: state.rooms,
                        selections: state.selections,
                        needsReview: state.needsReview,
                        existingPlumbingPoints: state.existingPlumbingPoints,
                      }}
                    />
                  : <p role="alert">{copy.errors.invalid}</p>;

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
          {draftNotice ? <p className={styles.draftNotice} role="status">{draftNotice}</p> : null}
          <section className={styles.workCard}>
            <h2 ref={stepHeading} tabIndex={-1}>
              {copy.steps[currentStep]}
            </h2>
            {areaError || ceilingError ? (
              <div className={styles.errorSummary} role="alert" tabIndex={-1} ref={errorSummary}>
                {areaError ? <a href="#project-area">{areaError}</a> : ceilingError}
              </div>
            ) : null}
            {stepContent}
          </section>
          <div className={styles.controls}>
            <button type="button" className={styles.secondaryButton} onClick={() => moveTo(currentStep - 1)} disabled={currentStep === 0}>
              {copy.actions.back}
            </button>
            {currentStep < copy.steps.length - 1 ? (
              <button type="button" className={styles.primaryButton} onClick={advance}>
                {copy.actions.next}
              </button>
            ) : null}
          </div>
        </main>
        <Summary
          locale={locale}
          label={copy.summary.current}
          unresolvedLabel={copy.summary.unresolved}
          unresolvedCount={state.needsReview.length}
          totalTetri={totalTetri}
          savedLabel={draftReady && !draftNotice ? copy.summary.saved : undefined}
        />
      </div>
      <div className={styles.mobileBar}>
        <span>{copy.summary.current}</span>
        <strong>{formatGel(totalTetri, locale)}</strong>
        {state.needsReview.length > 0 ? <small>{copy.summary.unresolved}</small> : null}
        {currentStep < copy.steps.length - 1 ? (
          <button type="button" onClick={advance} aria-label={copy.actions.next}>
            {copy.actions.next}
          </button>
        ) : null}
      </div>
    </div>
  );
}
