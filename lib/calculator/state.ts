import {
  addWorkSelection,
  removeWorkSelection,
  updateWorkSelection,
  type WorkSelection,
} from "./dependencies";
import { parseQuantity } from "./money";
import type { EstimateProject, EstimateRoom, NeedsReviewEntry } from "./snapshot";
import { CALCULATOR_SCHEMA_VERSION } from "./version";

export interface CalculatorState {
  schemaVersion: number;
  currentStep: number;
  project: EstimateProject;
  rooms: readonly EstimateRoom[];
  selections: readonly WorkSelection[];
  needsReview: readonly NeedsReviewEntry[];
}

type InitialValues = Partial<Record<"area" | "city" | "condition", string>> | URLSearchParams;
type ProjectField = keyof EstimateProject;
type RoomField = Exclude<keyof EstimateRoom, "id">;

export type CalculatorAction =
  | { type: "hydrate"; state: CalculatorState }
  | { type: "step/set"; step: number }
  | { type: "project/set"; field: ProjectField; value: string }
  | { type: "project/toggle-service"; itemId: "AR-001" | "DS-001"; selected: boolean }
  | { type: "room/add"; roomId: string; name: string }
  | { type: "room/set"; roomId: string; field: RoomField; value: string }
  | { type: "room/remove"; roomId: string };

function getInitialValue(values: InitialValues | undefined, key: "area" | "city" | "condition"): string | undefined {
  if (!values) return undefined;
  return values instanceof URLSearchParams ? values.get(key) ?? undefined : values[key];
}

function validArea(value: string | undefined): string {
  if (!value) return "";
  try {
    return parseQuantity(value) > 0 ? value : "";
  } catch {
    return "";
  }
}

export function createInitialCalculatorState(values?: InitialValues): CalculatorState {
  const city = getInitialValue(values, "city");
  const condition = getInitialValue(values, "condition");
  return {
    schemaVersion: CALCULATOR_SCHEMA_VERSION,
    currentStep: 0,
    project: {
      area: validArea(getInitialValue(values, "area")),
      city: city === "batumi" ? "batumi" : "tbilisi",
      condition: condition === "old" || condition === "partially_renovated" ? condition : "new",
    },
    rooms: [],
    selections: [],
    needsReview: [],
  };
}

function syncProjectServiceArea(selections: readonly WorkSelection[], area: string): readonly WorkSelection[] {
  let next = selections;
  for (const itemId of ["AR-001", "DS-001"] as const) {
    if (next.some((selection) => selection.scopeId === "project" && selection.itemId === itemId)) {
      next = updateWorkSelection(next, { scopeId: "project", itemId, quantity: validArea(area) || "0" }).selections;
    }
  }
  return next;
}

export function calculatorReducer(state: CalculatorState, action: CalculatorAction): CalculatorState {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "step/set":
      return { ...state, currentStep: Math.max(0, Math.min(7, Math.trunc(action.step))) };
    case "project/set": {
      if (action.field === "city" && action.value !== "tbilisi" && action.value !== "batumi") return state;
      if (
        action.field === "condition" &&
        action.value !== "new" &&
        action.value !== "old" &&
        action.value !== "partially_renovated"
      ) {
        return state;
      }
      const project = { ...state.project, [action.field]: action.value } as EstimateProject;
      return {
        ...state,
        project,
        selections: action.field === "area" ? syncProjectServiceArea(state.selections, action.value) : state.selections,
      };
    }
    case "project/toggle-service": {
      const existing = state.selections.some(
        (selection) => selection.scopeId === "project" && selection.itemId === action.itemId,
      );
      if (action.selected === existing) return state;
      const result = action.selected
        ? addWorkSelection(state.selections, {
            scopeId: "project",
            itemId: action.itemId,
            quantity: validArea(state.project.area) || "0",
          })
        : removeWorkSelection(state.selections, { scopeId: "project", itemId: action.itemId });
      return { ...state, selections: result.selections };
    }
    case "room/add":
      if (state.rooms.some((room) => room.id === action.roomId)) return state;
      return {
        ...state,
        rooms: [
          ...state.rooms,
          {
            id: action.roomId,
            name: action.name,
            type: "living",
            floorArea: "",
            wallArea: "",
            ceilingArea: "",
            perimeter: "",
          },
        ],
      };
    case "room/set":
      return {
        ...state,
        rooms: state.rooms.map((room) => (room.id === action.roomId ? { ...room, [action.field]: action.value } : room)),
      };
    case "room/remove":
      return {
        ...state,
        rooms: state.rooms.filter((room) => room.id !== action.roomId),
        selections: state.selections.filter((selection) => selection.scopeId !== action.roomId),
        needsReview: state.needsReview.filter((entry) => entry.scopeId !== action.roomId),
      };
    default:
      return state;
  }
}
