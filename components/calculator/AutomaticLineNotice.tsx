import type { Dispatch } from "react";

import type { CalculatorCopy } from "../../lib/calculator/copy";
import type { WorkSelection } from "../../lib/calculator/dependencies";
import type { CalculatorAction } from "../../lib/calculator/state";
import styles from "./calculator.module.css";

export function AutomaticLineNotice({
  selection,
  copy,
  dispatch,
}: {
  selection: WorkSelection;
  copy: CalculatorCopy;
  dispatch: Dispatch<CalculatorAction>;
}) {
  if (selection.provenance === "manual") return null;
  return (
    <div className={styles.automaticNotice} role="status">
      <span>{copy.work.automatic}</span>
      {selection.provenance === "automatic-overridden" ? (
        <button
          type="button"
          onClick={() => dispatch({ type: "selection/reset", scopeId: selection.scopeId, itemId: selection.itemId })}
        >
          {copy.work.resetAutomatic}
        </button>
      ) : null}
    </div>
  );
}
