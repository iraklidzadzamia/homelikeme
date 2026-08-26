import { getCatalogItem } from "./catalog";
import { parseQuantity } from "./money";
import type { CatalogUnit } from "./types";
import type { WorkSelection } from "./dependencies";
import type { EstimateRoom } from "./snapshot";

type ValidationFailure = { valid: false; code: string };
type QuantitySuccess = { valid: true; quantity: number; omitted: boolean };
export type QuantityValidation = ValidationFailure | QuantitySuccess;

const DISCRETE_UNITS: readonly CatalogUnit[] = ["piece", "point", "room", "section", "segment"];
export const CEILING_FINISH_IDS = ["CE-001", "CE-002", "CE-003", "CE-004", "CE-005"] as const;

export function validateQuantity(value: string, unit: CatalogUnit): QuantityValidation {
  let quantity: number;

  try {
    quantity = parseQuantity(value);
  } catch {
    return { valid: false, code: "invalid_quantity" };
  }

  if (DISCRETE_UNITS.includes(unit) && quantity % 1_000 !== 0) {
    return { valid: false, code: "whole_number_required" };
  }

  return { valid: true, quantity, omitted: quantity === 0 };
}

export function validateCatalogSelection(id: string, value: string): QuantityValidation {
  const item = getCatalogItem(id);
  if (!item) return { valid: false, code: "unknown_item" };
  if (item.status !== "active") return { valid: false, code: "inactive_item" };
  return validateQuantity(value, item.unit);
}

export function validateSurfaceAllocation({
  available,
  allocations,
}: {
  available: string;
  allocations: readonly string[];
}):
  | ValidationFailure
  | { valid: true; available: number; allocated: number; warning?: "surface_overallocated" } {
  let availableQuantity: number;
  let allocated: number;

  try {
    availableQuantity = parseQuantity(available);
    allocated = allocations.reduce((sum, quantity) => sum + parseQuantity(quantity), 0);
  } catch {
    return { valid: false, code: "invalid_surface_allocation" };
  }

  return {
    valid: true,
    available: availableQuantity,
    allocated,
    ...(allocated > availableQuantity ? { warning: "surface_overallocated" as const } : {}),
  };
}

export function validateRoomCeilingAllocation({
  room,
  selections,
}: {
  room: EstimateRoom;
  selections: readonly WorkSelection[];
}):
  | ValidationFailure
  | { valid: true; available: number; allocated: number; exceeded: boolean } {
  const allocations = selections.filter((selection) => {
    if (selection.scopeId !== room.id) return false;
    return CEILING_FINISH_IDS.includes(selection.itemId as (typeof CEILING_FINISH_IDS)[number]);
  });
  const available = room.ceilingArea || room.floorArea;

  if (allocations.length === 0) {
    let availableQuantity = 0;
    try {
      if (available) availableQuantity = parseQuantity(available);
    } catch {
      return { valid: false, code: "invalid_ceiling_allocation" };
    }
    return { valid: true, available: availableQuantity, allocated: 0, exceeded: false };
  }
  if (!available) return { valid: false, code: "ceiling_area_required" };

  const allocation = validateSurfaceAllocation({
    available,
    allocations: allocations.map((selection) => selection.quantity),
  });
  if (!allocation.valid) return { valid: false, code: "invalid_ceiling_allocation" };
  if (allocation.available <= 0) return { valid: false, code: "ceiling_area_required" };
  return {
    valid: true,
    available: allocation.available,
    allocated: allocation.allocated,
    exceeded: allocation.warning === "surface_overallocated",
  };
}

export function validateProjectRoomArea({
  projectArea,
  roomAreas,
}: {
  projectArea: string;
  roomAreas: readonly string[];
}): ValidationFailure | { valid: true; project: number; rooms: number; warning?: "project_room_area_mismatch" } {
  let project: number;
  let rooms: number;
  try {
    project = parseQuantity(projectArea);
    rooms = roomAreas.filter(Boolean).reduce((sum, area) => sum + parseQuantity(area), 0);
  } catch {
    return { valid: false, code: "invalid_project_room_area" };
  }
  const tolerance = Math.max(5_000, Math.round(project * 0.1));
  const mismatch = rooms > 0 && Math.abs(project - rooms) > tolerance;
  return { valid: true, project, rooms, ...(mismatch ? { warning: "project_room_area_mismatch" as const } : {}) };
}
