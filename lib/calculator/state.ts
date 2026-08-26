import {
  addWorkSelection,
  removeWorkSelection,
  resetAutomaticSelection,
  resolveDependencies,
  updateWorkSelection,
  type DependencyContext,
  type DependencyNotice,
  type WorkSelection,
} from "./dependencies";
import { getCatalogItem } from "./catalog";
import { calculateGelLine, convertUsdLine, parseQuantity } from "./money";
import {
  deriveHeatingSelection,
  isTowelRailItemId,
  otherTowelRailItemId,
  syncRoomDerivedHeating,
  type HeatingItemId,
  type TowelRailItemId,
} from "./heating";
import type { ExchangeRateSnapshot } from "./calculate";
import type { EstimateProject, EstimateRoom, NeedsReviewEntry } from "./snapshot";
import type { CatalogCategory, RoomType } from "./types";
import { defaultWetRoomClassification, isRoomType } from "./rooms";
import { estimateSkirtingQuantity, isSkirtingItemId, syncAutomaticSkirtingSelections } from "./skirting";
import { CALCULATOR_SCHEMA_VERSION, CALCULATOR_STEP_COUNT } from "./version";
import { isWorkItemAvailableForRoom, removeUnavailableRoomSelections } from "./applicability";

export interface CalculatorState {
  schemaVersion: number;
  currentStep: number;
  project: EstimateProject;
  rooms: readonly EstimateRoom[];
  selections: readonly WorkSelection[];
  needsReview: readonly NeedsReviewEntry[];
  existingPlumbingPoints: Readonly<Record<string, readonly string[]>>;
  dependencyNotices: readonly DependencyNotice[];
  exchangeRate?: ExchangeRateSnapshot;
  exchangeRateStatus: "idle" | "loading" | "ready" | "error";
}

type InitialValues = Partial<Record<"area" | "city" | "condition", string>> | URLSearchParams;
type ProjectField = keyof EstimateProject;
type RoomTextField = Exclude<keyof EstimateRoom, "id" | "isWetRoom" | "wallAreaSource" | "ceilingAreaSource">;

export type CalculatorAction =
  | { type: "hydrate"; state: CalculatorState }
  | { type: "step/set"; step: number }
  | { type: "project/set"; field: ProjectField; value: string }
  | { type: "project/toggle-service"; itemId: "AR-001" | "DS-001"; selected: boolean }
  | { type: "room/add"; roomId: string; roomType: RoomType }
  | { type: "room/set"; roomId: string; field: RoomTextField; value: string }
  | { type: "room/set"; roomId: string; field: "isWetRoom"; value: boolean }
  | { type: "room/reset-area"; roomId: string; field: "wallArea" | "ceilingArea" }
  | { type: "room/remove"; roomId: string }
  | { type: "selection/toggle"; scopeId: string; itemId: string; quantity: string; selected: boolean }
  | { type: "selection/set"; scopeId: string; itemId: string; quantity: string }
  | { type: "selection/reset"; scopeId: string; itemId: string }
  | { type: "heating/toggle"; roomId: string; itemId: HeatingItemId; selected: boolean }
  | { type: "heating/set-area"; roomId: string; quantity: string }
  | { type: "heating/set-towel-quantity"; roomId: string; itemId: TowelRailItemId; quantity: string }
  | { type: "review/toggle"; scopeId: string; category: CatalogCategory; selected: boolean }
  | { type: "plumbing/existing-point"; scopeId: string; itemId: "PLB-008" | "PLB-013"; exists: boolean }
  | { type: "rate/loading" }
  | { type: "rate/success"; rate: ExchangeRateSnapshot }
  | { type: "rate/error" }
  | { type: "rate/clear" };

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
    existingPlumbingPoints: {},
    dependencyNotices: [],
    exchangeRateStatus: "idle",
  };
}

export function dependencyContextForState(state: Pick<CalculatorState, "rooms" | "existingPlumbingPoints">): DependencyContext {
  return {
    wetZoneScopeIds: state.rooms.filter((room) => room.isWetRoom).map((room) => room.id),
    roomFloorAreas: Object.fromEntries(state.rooms.map((room) => [room.id, room.floorArea])),
    existingPlumbingPoints: state.existingPlumbingPoints,
  };
}

function formatScaledQuantity(value: number): string {
  const whole = Math.floor(value / 1_000);
  const fraction = String(value % 1_000).padStart(3, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
}

function automaticRoomArea(floorArea: string, multiplier: number): string {
  if (!floorArea) return "";
  try {
    return formatScaledQuantity(parseQuantity(floorArea) * multiplier);
  } catch {
    return "";
  }
}

function normalizeRoomAreaSources(room: EstimateRoom): EstimateRoom {
  return {
    ...room,
    wallAreaSource: room.wallAreaSource === "automatic" || room.wallAreaSource === "manual"
      ? room.wallAreaSource
      : room.wallArea ? "manual" : "automatic",
    ceilingAreaSource: room.ceilingAreaSource === "automatic" || room.ceilingAreaSource === "manual"
      ? room.ceilingAreaSource
      : room.ceilingArea ? "manual" : "automatic",
  };
}

export function getDraftTotalTetri(state: Pick<CalculatorState, "selections" | "exchangeRate">): number {
  return state.selections.reduce((total, selection) => {
    const item = getCatalogItem(selection.itemId);
    if (!item || item.status !== "active") return total;
    try {
      const lineTotal = item.currency === "GEL"
        ? calculateGelLine({ unitPriceGel: item.price, quantity: selection.quantity })
        : state.exchangeRate
          ? convertUsdLine({ unitPriceUsd: item.price, quantity: selection.quantity, gelPerUsd: state.exchangeRate.gelPerUsd })
          : 0;
      return total + lineTotal;
    } catch {
      return total;
    }
  }, 0);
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
    case "hydrate": {
      const next = {
        ...action.state,
        rooms: action.state.rooms.map(normalizeRoomAreaSources),
        selections: removeUnavailableRoomSelections(action.state.selections, action.state.rooms),
      };
      const result = resolveDependencies(next.selections, dependencyContextForState(next));
      return { ...next, selections: result.selections, dependencyNotices: result.notices };
    }
    case "step/set":
      return { ...state, currentStep: Math.max(0, Math.min(CALCULATOR_STEP_COUNT - 1, Math.trunc(action.step))) };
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
      return { ...state, selections: result.selections, dependencyNotices: result.notices };
    }
    case "room/add":
      if (state.rooms.some((room) => room.id === action.roomId)) return state;
      return {
        ...state,
        rooms: [
          ...state.rooms,
          {
            id: action.roomId,
            name: "",
            type: action.roomType,
            isWetRoom: defaultWetRoomClassification(action.roomType),
            floorArea: "",
            wallArea: "",
            wallAreaSource: "automatic",
            ceilingArea: "",
            ceilingAreaSource: "automatic",
            perimeter: "",
          },
        ],
      };
    case "room/set":
      {
        const nextRoomType = action.field === "type" && isRoomType(action.value) ? action.value : undefined;
        if (action.field === "type" && !nextRoomType) return state;
        let selections = action.field === "floorArea"
          ? syncRoomDerivedHeating(state.selections, action.roomId, action.value)
          : state.selections;
        const rooms = state.rooms.map((room) => {
          if (room.id !== action.roomId) return room;
          if (action.field === "type") {
            return { ...room, type: nextRoomType!, isWetRoom: defaultWetRoomClassification(nextRoomType!) };
          }
          if (action.field === "floorArea") {
            return {
              ...room,
              floorArea: action.value,
              ...(room.wallAreaSource !== "manual"
                ? { wallArea: automaticRoomArea(action.value, 3), wallAreaSource: "automatic" as const }
                : {}),
              ...(room.ceilingAreaSource !== "manual"
                ? { ceilingArea: automaticRoomArea(action.value, 1), ceilingAreaSource: "automatic" as const }
                : {}),
            };
          }
          if (action.field === "wallArea") return { ...room, wallArea: action.value, wallAreaSource: "manual" as const };
          if (action.field === "ceilingArea") return { ...room, ceilingArea: action.value, ceilingAreaSource: "manual" as const };
          return { ...room, [action.field]: action.value };
        });
        if (!rooms.find((room) => room.id === action.roomId)?.isWetRoom) {
          selections = selections.filter((selection) =>
            selection.scopeId !== action.roomId || !isTowelRailItemId(selection.itemId));
        }
        const updatedRoom = rooms.find((room) => room.id === action.roomId);
        if (updatedRoom) {
          selections = selections.filter((selection) =>
            selection.scopeId !== action.roomId || isWorkItemAvailableForRoom(selection.itemId, updatedRoom));
        }
        if (updatedRoom && (action.field === "floorArea" || action.field === "perimeter")) {
          try {
            selections = [...syncAutomaticSkirtingSelections(selections, updatedRoom)];
          } catch {
            // Keep the previous automatic estimate until valid room geometry is available.
          }
        }
        const next = {
          ...state,
          rooms,
          selections,
        };
        const result = resolveDependencies(next.selections, dependencyContextForState(next));
        return { ...next, selections: result.selections, dependencyNotices: result.notices };
      }
    case "room/reset-area": {
      const rooms = state.rooms.map((room) => {
        if (room.id !== action.roomId) return room;
        return action.field === "wallArea"
          ? { ...room, wallArea: automaticRoomArea(room.floorArea, 3), wallAreaSource: "automatic" as const }
          : { ...room, ceilingArea: automaticRoomArea(room.floorArea, 1), ceilingAreaSource: "automatic" as const };
      });
      return { ...state, rooms };
    }
    case "room/remove": {
      const next = {
        ...state,
        rooms: state.rooms.filter((room) => room.id !== action.roomId),
        selections: state.selections.filter((selection) => selection.scopeId !== action.roomId),
        needsReview: state.needsReview.filter((entry) => entry.scopeId !== action.roomId),
        existingPlumbingPoints: Object.fromEntries(
          Object.entries(state.existingPlumbingPoints).filter(([scopeId]) => scopeId !== action.roomId),
        ),
      };
      const result = resolveDependencies(next.selections, dependencyContextForState(next));
      return { ...next, selections: result.selections, dependencyNotices: result.notices };
    }
    case "selection/toggle": {
      const context = dependencyContextForState(state);
      try {
        const room = state.rooms.find((candidate) => candidate.id === action.scopeId);
        if (!isWorkItemAvailableForRoom(action.itemId, room)) return state;
        const skirting = isSkirtingItemId(action.itemId);
        if (skirting && !room) return state;
        const result = action.selected
          ? addWorkSelection(state.selections, {
              scopeId: action.scopeId,
              itemId: action.itemId,
              quantity: skirting ? estimateSkirtingQuantity(room!) : action.quantity,
              ...(skirting ? { quantitySource: "automatic" as const } : {}),
            }, context)
          : removeWorkSelection(state.selections, { scopeId: action.scopeId, itemId: action.itemId }, context);
        return { ...state, selections: result.selections, dependencyNotices: result.notices };
      } catch {
        return state;
      }
    }
    case "selection/set": {
      try {
        const result = updateWorkSelection(
          state.selections,
          {
            scopeId: action.scopeId,
            itemId: action.itemId,
            quantity: action.quantity || "0",
            ...(isSkirtingItemId(action.itemId) ? { quantitySource: "manual" as const } : {}),
          },
          dependencyContextForState(state),
        );
        return { ...state, selections: result.selections, dependencyNotices: result.notices };
      } catch {
        return state;
      }
    }
    case "selection/reset": {
      const result = resetAutomaticSelection(
        state.selections,
        { scopeId: action.scopeId, itemId: action.itemId },
        dependencyContextForState(state),
      );
      return { ...state, selections: result.selections, dependencyNotices: result.notices };
    }
    case "heating/toggle": {
      const existing = state.selections.some(
        (selection) => selection.scopeId === action.roomId && selection.itemId === action.itemId,
      );
      if (existing === action.selected) return state;
      try {
        const room = state.rooms.find((candidate) => candidate.id === action.roomId);
        if (!room) return state;
        if (isTowelRailItemId(action.itemId) && !room.isWetRoom) return state;
        let selections = state.selections;
        if (action.selected && isTowelRailItemId(action.itemId)) {
          selections = removeWorkSelection(
            selections,
            { scopeId: room.id, itemId: otherTowelRailItemId(action.itemId) },
            dependencyContextForState(state),
          ).selections;
        }
        const result = action.selected
          ? addWorkSelection(selections, {
              scopeId: room.id,
              itemId: action.itemId,
              quantity: deriveHeatingSelection(action.itemId, room.floorArea).quantity,
            }, dependencyContextForState(state))
          : removeWorkSelection(
              selections,
              { scopeId: room.id, itemId: action.itemId },
              dependencyContextForState(state),
            );
        return { ...state, selections: result.selections, dependencyNotices: result.notices };
      } catch {
        return state;
      }
    }
    case "heating/set-area": {
      if (!state.selections.some((selection) => selection.scopeId === action.roomId && selection.itemId === "HT-006")) {
        return state;
      }
      return {
        ...state,
        selections: state.selections.map((selection) =>
          selection.scopeId === action.roomId && selection.itemId === "HT-006"
            ? { ...selection, quantity: action.quantity }
            : selection,
        ),
      };
    }
    case "heating/set-towel-quantity": {
      if (!state.selections.some((selection) =>
        selection.scopeId === action.roomId && selection.itemId === action.itemId)) {
        return state;
      }
      return {
        ...state,
        selections: state.selections.map((selection) =>
          selection.scopeId === action.roomId && selection.itemId === action.itemId
            ? { ...selection, quantity: action.quantity }
            : selection,
        ),
      };
    }
    case "review/toggle": {
      const code = `advise_${action.category}`;
      const without = state.needsReview.filter(
        (entry) => !(entry.scopeId === action.scopeId && entry.category === action.category && entry.code === code),
      );
      return {
        ...state,
        needsReview: action.selected ? [...without, { scopeId: action.scopeId, category: action.category, code }] : without,
      };
    }
    case "plumbing/existing-point": {
      const current = state.existingPlumbingPoints[action.scopeId] ?? [];
      const updated = action.exists
        ? [...new Set([...current, action.itemId])]
        : current.filter((itemId) => itemId !== action.itemId);
      const next = {
        ...state,
        existingPlumbingPoints: { ...state.existingPlumbingPoints, [action.scopeId]: updated },
      };
      const result = resolveDependencies(next.selections, dependencyContextForState(next));
      return { ...next, selections: result.selections, dependencyNotices: result.notices };
    }
    case "rate/loading":
      return { ...state, exchangeRate: undefined, exchangeRateStatus: "loading" };
    case "rate/success":
      return { ...state, exchangeRate: { ...action.rate }, exchangeRateStatus: "ready" };
    case "rate/error":
      return { ...state, exchangeRate: undefined, exchangeRateStatus: "error" };
    case "rate/clear":
      return state.exchangeRateStatus === "idle" && !state.exchangeRate
        ? state
        : { ...state, exchangeRate: undefined, exchangeRateStatus: "idle" };
    default:
      return state;
  }
}
