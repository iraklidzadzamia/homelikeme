import type { CalculatorState } from "./state";
import { CALCULATOR_SCHEMA_VERSION, CALCULATOR_STEP_COUNT } from "./version";
import { defaultWetRoomClassification, isRoomType } from "./rooms";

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
    Number(state.currentStep) >= 0 && Number(state.currentStep) < CALCULATOR_STEP_COUNT &&
    typeof state.project === "object" &&
    typeof state.project?.area === "string" &&
    (state.project.city === "tbilisi" || state.project.city === "batumi") &&
    (state.project.condition === "new" || state.project.condition === "old" || state.project.condition === "partially_renovated") &&
    Array.isArray(state.rooms) && state.rooms.every((room) => room && typeof room === "object" &&
      typeof room.id === "string" && typeof room.name === "string" && typeof room.type === "string" &&
      (typeof room.isWetRoom === "boolean" || typeof room.isWetRoom === "undefined") &&
      typeof room.floorArea === "string" && typeof room.wallArea === "string" &&
      typeof room.ceilingArea === "string" && typeof room.perimeter === "string") &&
    Array.isArray(state.selections) && state.selections.every((selection) => selection && typeof selection === "object" &&
      typeof selection.scopeId === "string" && typeof selection.itemId === "string" && typeof selection.quantity === "string" &&
      (selection.provenance === "manual" || selection.provenance === "automatic" || selection.provenance === "automatic-overridden") &&
      (typeof selection.quantitySource === "undefined" || selection.quantitySource === "automatic" || selection.quantitySource === "manual") &&
      Array.isArray(selection.sourceItemIds) && selection.sourceItemIds.every((id: unknown) => typeof id === "string")) &&
    Array.isArray(state.needsReview) && state.needsReview.every((entry) => entry && typeof entry === "object" &&
      typeof entry.scopeId === "string" && typeof entry.category === "string" && typeof entry.code === "string") &&
    typeof state.existingPlumbingPoints === "object" &&
    state.existingPlumbingPoints !== null && Object.values(state.existingPlumbingPoints).every((ids) =>
      Array.isArray(ids) && ids.every((id: unknown) => typeof id === "string")) &&
    Array.isArray(state.dependencyNotices) && state.dependencyNotices.every((notice) => notice && typeof notice === "object" &&
      typeof notice.code === "string" && typeof notice.scopeId === "string" && typeof notice.itemId === "string") &&
    (state.exchangeRateStatus === "idle" ||
      state.exchangeRateStatus === "loading" ||
      state.exchangeRateStatus === "ready" ||
      state.exchangeRateStatus === "error") &&
    (!state.exchangeRate || (
      typeof state.exchangeRate.gelPerUsd === "string" && typeof state.exchangeRate.source === "string" &&
      typeof state.exchangeRate.retrievedAt === "string" && typeof state.exchangeRate.validFor === "string"
    ))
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
  return {
    status: "loaded",
    state: {
      ...candidate.state,
      rooms: candidate.state.rooms.map((room) => ({
        ...room,
        wallAreaSource: room.wallAreaSource === "automatic" || room.wallAreaSource === "manual"
          ? room.wallAreaSource
          : room.wallArea ? "manual" : "automatic",
        ceilingAreaSource: room.ceilingAreaSource === "automatic" || room.ceilingAreaSource === "manual"
          ? room.ceilingAreaSource
          : room.ceilingArea ? "manual" : "automatic",
        isWetRoom: typeof room.isWetRoom === "boolean"
          ? room.isWetRoom
          : defaultWetRoomClassification(isRoomType(room.type) ? room.type : "other"),
      })),
    },
  };
}

export function clearCalculatorDraft(storage: DraftStorage): void {
  storage.removeItem(CALCULATOR_DRAFT_KEY);
}
