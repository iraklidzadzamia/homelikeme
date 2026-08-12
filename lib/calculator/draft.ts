import type { CalculatorState } from "./state";
import { CALCULATOR_SCHEMA_VERSION } from "./version";

export const CALCULATOR_DRAFT_KEY = "homelikeme:renovation-calculator:draft";

type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type DraftResult =
  | { status: "empty" }
  | { status: "invalid" }
  | { status: "incompatible" }
  | { status: "loaded"; state: CalculatorState };

function isCalculatorState(value: unknown): value is CalculatorState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<CalculatorState>;
  return (
    state.schemaVersion === CALCULATOR_SCHEMA_VERSION &&
    Number.isInteger(state.currentStep) &&
    typeof state.project === "object" &&
    typeof state.project?.area === "string" &&
    (state.project.city === "tbilisi" || state.project.city === "batumi") &&
    (state.project.condition === "new" || state.project.condition === "old" || state.project.condition === "partially_renovated") &&
    Array.isArray(state.rooms) &&
    Array.isArray(state.selections) &&
    Array.isArray(state.needsReview) &&
    typeof state.existingPlumbingPoints === "object" &&
    Array.isArray(state.dependencyNotices) &&
    (state.exchangeRateStatus === "idle" ||
      state.exchangeRateStatus === "loading" ||
      state.exchangeRateStatus === "ready" ||
      state.exchangeRateStatus === "error")
  );
}

export function saveCalculatorDraft(storage: DraftStorage, state: CalculatorState): void {
  storage.setItem(CALCULATOR_DRAFT_KEY, JSON.stringify({ schemaVersion: CALCULATOR_SCHEMA_VERSION, state }));
}

export function loadCalculatorDraft(storage: DraftStorage): DraftResult {
  const serialized = storage.getItem(CALCULATOR_DRAFT_KEY);
  if (!serialized) return { status: "empty" };

  let envelope: unknown;
  try {
    envelope = JSON.parse(serialized);
  } catch {
    return { status: "invalid" };
  }

  if (!envelope || typeof envelope !== "object" || !("schemaVersion" in envelope)) return { status: "invalid" };
  const candidate = envelope as { schemaVersion?: unknown; state?: unknown };
  if (candidate.schemaVersion !== CALCULATOR_SCHEMA_VERSION) return { status: "incompatible" };
  if (!isCalculatorState(candidate.state)) return { status: "invalid" };
  return { status: "loaded", state: candidate.state };
}

export function clearCalculatorDraft(storage: DraftStorage): void {
  storage.removeItem(CALCULATOR_DRAFT_KEY);
}
