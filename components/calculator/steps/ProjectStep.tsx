import type { Dispatch } from "react";

import type { CalculatorCopy } from "../../../lib/calculator/copy";
import type { CalculatorAction, CalculatorState } from "../../../lib/calculator/state";
import styles from "../calculator.module.css";

export function ProjectStep({
  state,
  copy,
  dispatch,
  areaError,
}: {
  state: CalculatorState;
  copy: CalculatorCopy;
  dispatch: Dispatch<CalculatorAction>;
  areaError?: string;
}) {
  const selected = (itemId: string) => state.selections.some((line) => line.scopeId === "project" && line.itemId === itemId);
  return (
    <div className={styles.stepBody}>
      <p>{copy.intro}</p>
      <div className={styles.formGrid}>
        <div className={styles.field}>
          <label htmlFor="project-area"><span>{copy.fields.area}</span></label>
          <input
            id="project-area"
            type="number"
            min="1"
            step="0.1"
            inputMode="decimal"
            value={state.project.area}
            aria-invalid={areaError ? true : undefined}
            aria-describedby={areaError ? "project-area-error" : undefined}
            onChange={(event) => dispatch({ type: "project/set", field: "area", value: event.target.value })}
          />
          {areaError ? <small className={styles.fieldError} id="project-area-error">{areaError}</small> : null}
        </div>
        <label className={styles.field}>
          <span>{copy.fields.city}</span>
          <select value={state.project.city} onChange={(event) => dispatch({ type: "project/set", field: "city", value: event.target.value })}>
            <option value="tbilisi">{copy.cities.tbilisi}</option>
            <option value="batumi">{copy.cities.batumi}</option>
          </select>
        </label>
        <label className={styles.field}>
          <span>{copy.fields.condition}</span>
          <select
            value={state.project.condition}
            onChange={(event) => dispatch({ type: "project/set", field: "condition", value: event.target.value })}
          >
            <option value="new">{copy.conditions.new}</option>
            <option value="old">{copy.conditions.old}</option>
            <option value="partially_renovated">{copy.conditions.partially_renovated}</option>
          </select>
        </label>
      </div>
      <fieldset className={styles.options}>
        <legend>{copy.services.title}</legend>
        <label className={styles.optionCard}>
          <input
            type="checkbox"
            checked={selected("AR-001")}
            onChange={(event) => dispatch({ type: "project/toggle-service", itemId: "AR-001", selected: event.target.checked })}
          />
          <span>{copy.services.architecture}</span>
        </label>
        <label className={styles.optionCard}>
          <input
            type="checkbox"
            checked={selected("DS-001")}
            onChange={(event) => dispatch({ type: "project/toggle-service", itemId: "DS-001", selected: event.target.checked })}
          />
          <span>{copy.services.design}</span>
        </label>
      </fieldset>
      {state.exchangeRateStatus === "loading" ? <p className={styles.rateStatus}>{copy.rate.loading}</p> : null}
      {state.exchangeRateStatus === "ready" && state.exchangeRate ? (
        <p className={styles.rateStatus}>
          {copy.rate.label}: 1 USD = {state.exchangeRate.gelPerUsd} GEL · {state.exchangeRate.validFor}
        </p>
      ) : null}
      {state.exchangeRateStatus === "error" ? <p className={styles.rateError} role="alert">{copy.errors.rate}</p> : null}
    </div>
  );
}
