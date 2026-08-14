import { getCatalogItem } from "./catalog";
import type { WorkSelection } from "./dependencies";
import { parseQuantity } from "./money";

export const HEATING_ITEM_IDS = ["HT-001", "HT-002", "HT-003", "HT-004", "HT-005", "HT-006"] as const;

export type HeatingItemId = (typeof HEATING_ITEM_IDS)[number];

export type HeatingCalculationMeta =
  | { kind: "room"; roomArea: string }
  | { kind: "sections"; roomArea: string; coverageM2PerSection: string; requiredSections: number }
  | { kind: "heated-area"; roomArea: string; heatedArea: string };

export interface DerivedHeatingSelection {
  quantity: string;
  meta: HeatingCalculationMeta;
  requiredSections?: number;
}

export function isHeatingItemId(value: string): value is HeatingItemId {
  return HEATING_ITEM_IDS.includes(value as HeatingItemId);
}

function positiveRoomArea(roomArea: string): number {
  try {
    const parsed = parseQuantity(roomArea);
    if (parsed > 0) return parsed;
  } catch {
    // A single customer-facing error is used for missing and malformed room area.
  }
  throw new RangeError("room_area_required");
}

export function deriveHeatingSelection(
  itemId: string,
  roomArea: string,
  heatedArea?: string,
): DerivedHeatingSelection {
  if (!isHeatingItemId(itemId)) throw new RangeError("unknown_heating_item");

  if (itemId === "HT-001") {
    return { quantity: "1", meta: { kind: "room", roomArea } };
  }

  const parsedRoomArea = positiveRoomArea(roomArea);

  if (itemId === "HT-006") {
    const quantity = heatedArea ?? roomArea;
    let parsedHeatedArea: number;
    try {
      parsedHeatedArea = parseQuantity(quantity);
    } catch {
      throw new RangeError("invalid_heated_area");
    }
    if (parsedHeatedArea <= 0) throw new RangeError("invalid_heated_area");
    if (parsedHeatedArea > parsedRoomArea) throw new RangeError("heated_area_exceeds_room");
    return { quantity, meta: { kind: "heated-area", roomArea, heatedArea: quantity } };
  }

  const item = getCatalogItem(itemId);
  if (!item || item.status !== "active" || !item.coverageM2PerSection) {
    throw new RangeError("invalid_heating_catalog_item");
  }
  const coverage = parseQuantity(item.coverageM2PerSection);
  const requiredSections = Math.ceil(parsedRoomArea / coverage);
  return {
    quantity: String(requiredSections),
    requiredSections,
    meta: {
      kind: "sections",
      roomArea,
      coverageM2PerSection: item.coverageM2PerSection,
      requiredSections,
    },
  };
}

export function normalizeHeatingSelections(
  selections: readonly WorkSelection[],
  roomAreasByScope: Readonly<Record<string, string>>,
): WorkSelection[] {
  return selections.map((selection) => {
    if (!isHeatingItemId(selection.itemId)) {
      return { ...selection, sourceItemIds: [...selection.sourceItemIds] };
    }
    const derived = deriveHeatingSelection(
      selection.itemId,
      roomAreasByScope[selection.scopeId] ?? "",
      selection.itemId === "HT-006" ? selection.quantity : undefined,
    );
    return { ...selection, quantity: derived.quantity, sourceItemIds: [...selection.sourceItemIds] };
  });
}

export function syncRoomDerivedHeating(
  selections: readonly WorkSelection[],
  roomId: string,
  roomArea: string,
): WorkSelection[] {
  return selections.map((selection) => {
    if (
      selection.scopeId !== roomId ||
      !isHeatingItemId(selection.itemId) ||
      selection.itemId === "HT-006"
    ) {
      return selection;
    }

    try {
      const derived = deriveHeatingSelection(selection.itemId, roomArea);
      return { ...selection, quantity: derived.quantity };
    } catch {
      return selection;
    }
  });
}
