import { describe, expect, it } from "vitest";

import {
  deriveHeatingSelection,
  normalizeHeatingSelections,
  syncRoomDerivedHeating,
} from "../../lib/calculator/heating";
import type { WorkSelection } from "../../lib/calculator/dependencies";

const selection = (itemId: string, quantity: string): WorkSelection => ({
  scopeId: "room-1",
  itemId,
  quantity,
  provenance: "manual",
  sourceItemIds: [],
});

describe("heating quantities", () => {
  it("always rounds sectional radiator quantities upward", () => {
    expect(deriveHeatingSelection("HT-002", "9")).toMatchObject({ quantity: "6", requiredSections: 6 });
    expect(deriveHeatingSelection("HT-002", "10")).toMatchObject({ quantity: "7", requiredSections: 7 });
    expect(deriveHeatingSelection("HT-004", "12")).toMatchObject({ quantity: "4", requiredSections: 4 });
    expect(deriveHeatingSelection("HT-004", "13")).toMatchObject({ quantity: "5", requiredSections: 5 });
  });

  it("uses one room for panel heating and validates the underfloor override", () => {
    expect(deriveHeatingSelection("HT-001", "").quantity).toBe("1");
    expect(deriveHeatingSelection("HT-006", "10").quantity).toBe("10");
    expect(deriveHeatingSelection("HT-006", "10", "6").quantity).toBe("6");
    expect(() => deriveHeatingSelection("HT-006", "10", "0")).toThrow("invalid_heated_area");
    expect(() => deriveHeatingSelection("HT-006", "10", "11")).toThrow("heated_area_exceeds_room");
  });

  it("authoritatively normalizes client quantities without removing different systems", () => {
    const normalized = normalizeHeatingSelections(
      [selection("HT-002", "1"), selection("HT-006", "6")],
      { "room-1": "10" },
    );
    expect(normalized.map((line) => [line.itemId, line.quantity])).toEqual([
      ["HT-002", "7"],
      ["HT-006", "6"],
    ]);
  });

  it("syncs derived radiator quantities but preserves an underfloor override", () => {
    const synced = syncRoomDerivedHeating(
      [selection("HT-002", "7"), selection("HT-006", "6")],
      "room-1",
      "13",
    );
    expect(synced.map((line) => [line.itemId, line.quantity])).toEqual([
      ["HT-002", "9"],
      ["HT-006", "6"],
    ]);
  });
});
