import { describe, expect, it } from "vitest";

import {
  deriveHeatingSelection,
  isTowelRailItemId,
  normalizeHeatingSelections,
  otherTowelRailItemId,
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

  it("defaults towel rails to one piece and accepts only positive integers", () => {
    expect(isTowelRailItemId("HT-007")).toBe(true);
    expect(isTowelRailItemId("HT-008")).toBe(true);
    expect(deriveHeatingSelection("HT-007", "").quantity).toBe("1");
    expect(deriveHeatingSelection("HT-008", "", "2").quantity).toBe("2");
    expect(() => deriveHeatingSelection("HT-007", "", "0")).toThrow("invalid_towel_quantity");
    expect(() => deriveHeatingSelection("HT-008", "", "1.5")).toThrow("invalid_towel_quantity");
    expect(otherTowelRailItemId("HT-007")).toBe("HT-008");
    expect(otherTowelRailItemId("HT-008")).toBe("HT-007");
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

  it("preserves an explicit towel quantity during authoritative normalization", () => {
    const normalized = normalizeHeatingSelections([selection("HT-008", "3")], { "room-1": "" });
    expect(normalized[0]).toMatchObject({ itemId: "HT-008", quantity: "3" });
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
