import { describe, expect, it } from "vitest";

import { isWorkItemAvailableForRoom } from "../../lib/calculator/applicability";
import type { EstimateRoom } from "../../lib/calculator/snapshot";

const room = (type: EstimateRoom["type"]): EstimateRoom => ({
  id: type,
  name: "",
  type,
  isWetRoom: false,
  floorArea: "10",
  wallArea: "",
  ceilingArea: "",
  perimeter: "",
});

describe("room work applicability", () => {
  it("limits only PLB-012 to kitchens", () => {
    expect(isWorkItemAvailableForRoom("PLB-012", room("kitchen"))).toBe(true);
    expect(isWorkItemAvailableForRoom("PLB-012", room("living"))).toBe(false);
    expect(isWorkItemAvailableForRoom("PLB-011", room("living"))).toBe(true);
  });
});
