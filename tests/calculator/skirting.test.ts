import { describe, expect, it } from "vitest";

import { estimateSkirtingQuantity } from "../../lib/calculator/skirting";

describe("skirting quantity estimation", () => {
  it("estimates the minimum perimeter from room area and rounds to one decimal", () => {
    expect(estimateSkirtingQuantity({ floorArea: "10", perimeter: "" })).toBe("12.7");
    expect(estimateSkirtingQuantity({ floorArea: "16", perimeter: "" })).toBe("16");
  });

  it("prefers an explicitly entered room perimeter", () => {
    expect(estimateSkirtingQuantity({ floorArea: "10", perimeter: "18.4" })).toBe("18.4");
  });

  it("falls back to room area when an entered perimeter is not positive or valid", () => {
    expect(estimateSkirtingQuantity({ floorArea: "10", perimeter: "-2" })).toBe("12.7");
    expect(estimateSkirtingQuantity({ floorArea: "10", perimeter: "invalid" })).toBe("12.7");
  });

  it("rejects missing or zero geometry instead of inventing a quantity", () => {
    expect(() => estimateSkirtingQuantity({ floorArea: "", perimeter: "" })).toThrow("room_area_required");
    expect(() => estimateSkirtingQuantity({ floorArea: "0", perimeter: "0" })).toThrow("room_area_required");
  });
});
