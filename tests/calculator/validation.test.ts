import { describe, expect, it } from "vitest";

import {
  validateCatalogSelection,
  validateProjectRoomArea,
  validateQuantity,
  validateSurfaceAllocation,
} from "../../lib/calculator/validation";

describe("calculator validation", () => {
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
