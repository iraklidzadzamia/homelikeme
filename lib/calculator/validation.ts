import { getCatalogItem } from "./catalog";
import { parseQuantity } from "./money";
import type { CatalogUnit } from "./types";

type ValidationFailure = { valid: false; code: string };
type QuantitySuccess = { valid: true; quantity: number; omitted: boolean };
export type QuantityValidation = ValidationFailure | QuantitySuccess;

const DISCRETE_UNITS: readonly CatalogUnit[] = ["piece", "point", "room", "section"];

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
