import { parseQuantity } from "./money";
import type { WorkSelection } from "./dependencies";
import type { EstimateRoom } from "./snapshot";

export const SKIRTING_ITEM_IDS = ["PL-001", "PL-002"] as const;
export type SkirtingItemId = (typeof SKIRTING_ITEM_IDS)[number];

export function isSkirtingItemId(value: string): value is SkirtingItemId {
  return SKIRTING_ITEM_IDS.includes(value as SkirtingItemId);
}

function positiveQuantity(value: string): number | undefined {
  if (!value.trim()) return undefined;
  try {
    const quantity = parseQuantity(value);
    return quantity > 0 ? quantity / 1_000 : undefined;
  } catch {
    return undefined;
  }
}

function formatOneDecimal(value: number, roundUp = false): string {
  const rounded = (roundUp ? Math.ceil(value * 10) : Math.round(value * 10)) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function estimateSkirtingQuantity({
  floorArea,
  perimeter,
}: Pick<EstimateRoom, "floorArea" | "perimeter">): string {
  const exactPerimeter = positiveQuantity(perimeter);
  if (exactPerimeter !== undefined) return formatOneDecimal(exactPerimeter);

  const area = positiveQuantity(floorArea);
  if (area === undefined) throw new RangeError("room_area_required");
  return formatOneDecimal(4 * Math.sqrt(area), true);
}

export function syncAutomaticSkirtingSelections(
  selections: readonly WorkSelection[],
  room: EstimateRoom,
): readonly WorkSelection[] {
  const quantity = estimateSkirtingQuantity(room);
  return selections.map((selection) =>
    selection.scopeId === room.id && isSkirtingItemId(selection.itemId) && selection.quantitySource === "automatic"
      ? { ...selection, quantity }
      : selection,
  );
}
