import { describe, expect, it } from "vitest";

import {
  CEILING_FINISH_IDS,
  validateCatalogSelection,
  validateProjectRoomArea,
  validateQuantity,
  validateSurfaceAllocation,
  validateRoomCeilingAllocation,
} from "../../lib/calculator/validation";
import type { EstimateRoom } from "../../lib/calculator/snapshot";
import type { WorkSelection } from "../../lib/calculator/dependencies";

describe("calculator validation", () => {
  const room: EstimateRoom = {
    id: "living",
    name: "",
    type: "living",
    isWetRoom: false,
    floorArea: "20",
    wallArea: "",
    ceilingArea: "20",
    perimeter: "",
  };

  it("validates the combined area of all selected ceiling finishes", () => {
    expect(CEILING_FINISH_IDS).toEqual(["CE-001", "CE-002", "CE-003", "CE-004", "CE-005"]);
    const selections: WorkSelection[] = [
      { scopeId: room.id, itemId: "CE-001", quantity: "12", provenance: "manual", sourceItemIds: [] },
      { scopeId: room.id, itemId: "CE-004", quantity: "8", provenance: "manual", sourceItemIds: [] },
    ];
    expect(validateRoomCeilingAllocation({ room, selections })).toEqual({
      valid: true,
      available: 20_000,
      allocated: 20_000,
      exceeded: false,
    });

    expect(validateRoomCeilingAllocation({ room, selections: selections.map((selection) => ({ ...selection, quantity: "20" })) })).toEqual({
      valid: true,
      available: 20_000,
      allocated: 40_000,
      exceeded: true,
    });
  });

  it("accepts valid decimal surface quantities", () => {
    expect(validateQuantity("12.375", "m2")).toMatchObject({ valid: true, quantity: 12_375 });
    expect(validateQuantity("8,5", "linear_m")).toMatchObject({ valid: true, quantity: 8_500 });
  });

  it.each(["", "-1", "abc", "1.2345"])("rejects invalid quantity %s", (value) => {
    expect(validateQuantity(value, "m2").valid).toBe(false);
  });

  it("requires integer counts for discrete units", () => {
    expect(validateQuantity("2", "piece").valid).toBe(true);
    expect(validateQuantity("2.5", "piece")).toMatchObject({ valid: false, code: "whole_number_required" });
    expect(validateQuantity("3", "segment")).toMatchObject({ valid: true });
    expect(validateQuantity("1.5", "segment")).toMatchObject({ valid: false, code: "whole_number_required" });
  });

  it("treats zero as an omitted line, not a priced selection", () => {
    expect(validateQuantity("0", "m2")).toMatchObject({ valid: true, quantity: 0, omitted: true });
  });

  it("rejects unknown and inactive catalogue IDs", () => {
    expect(validateCatalogSelection("FL-001", "20")).toMatchObject({ valid: true });
    expect(validateCatalogSelection("EL-005", "1")).toMatchObject({ valid: false, code: "inactive_item" });
    expect(validateCatalogSelection("NOPE-999", "1")).toMatchObject({ valid: false, code: "unknown_item" });
  });

  it("warns when allocated surface area exceeds the known room surface", () => {
    expect(validateSurfaceAllocation({ available: "20", allocations: ["10", "11"] })).toEqual({
      valid: true,
      warning: "surface_overallocated",
      available: 20_000,
      allocated: 21_000,
    });
    expect(validateSurfaceAllocation({ available: "20", allocations: ["10", "10"] }).warning).toBeUndefined();
  });

  it("warns on a meaningful project/room area mismatch without changing either value", () => {
    expect(validateProjectRoomArea({ projectArea: "80", roomAreas: ["50"] })).toMatchObject({
      valid: true,
      project: 80_000,
      rooms: 50_000,
      warning: "project_room_area_mismatch",
    });
    expect(validateProjectRoomArea({ projectArea: "80", roomAreas: ["76"] }).warning).toBeUndefined();
    expect(validateProjectRoomArea({ projectArea: "80", roomAreas: [""] }).warning).toBeUndefined();
  });
});
