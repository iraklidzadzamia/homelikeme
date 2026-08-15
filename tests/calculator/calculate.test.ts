import { describe, expect, it } from "vitest";

import { calculateEstimate } from "../../lib/calculator/calculate";
import { addWorkSelection, type WorkSelection } from "../../lib/calculator/dependencies";

describe("renovation estimate calculation", () => {
  it("reproduces the confirmed 20 m² Herringbone example", () => {
    const selections = addWorkSelection([], { scopeId: "living", itemId: "FL-002", quantity: "20" }).selections;
    const result = calculateEstimate({ city: "tbilisi", selections });

    expect(result.lines.map((line) => [line.itemId, line.totalTetri])).toEqual([
      ["FL-002", 260_000],
      ["FL-005", 50_000],
    ]);
    expect(result.totalTetri).toBe(310_000);
    expect(result.scopeSubtotals.living).toBe(310_000);
    expect(result.categorySubtotals.flooring).toBe(310_000);
  });

  it("uses the same 1.0 coefficient in Tbilisi and Batumi", () => {
    const selections = addWorkSelection([], { scopeId: "room", itemId: "WL-001", quantity: "10" }).selections;
    expect(calculateEstimate({ city: "tbilisi", selections }).totalTetri).toBe(72_000);
    expect(calculateEstimate({ city: "batumi", selections }).totalTetri).toBe(72_000);
  });

  it("keeps original USD totals and converts only the non-duplicated design service", () => {
    let result = addWorkSelection([], { scopeId: "project", itemId: "AR-001", quantity: "100" });
    result = addWorkSelection(result.selections, { scopeId: "project", itemId: "DS-001", quantity: "100" });

    const estimate = calculateEstimate({
      city: "tbilisi",
      selections: result.selections,
      exchangeRate: { gelPerUsd: "2.6281", source: "NBG", retrievedAt: "2026-08-13T00:00:00.000Z", validFor: "2026-08-13" },
    });

    expect(estimate.lines).toHaveLength(1);
    expect(estimate.lines[0]).toMatchObject({ itemId: "DS-001", originalTotalMinor: 200_000, totalTetri: 525_620 });
    expect(estimate.totalUsdCents).toBe(200_000);
  });

  it("groups mixed work by scope and category and omits zero lines", () => {
    let result = addWorkSelection([], { scopeId: "bedroom", itemId: "DR-001", quantity: "1" });
    result = addWorkSelection(result.selections, { scopeId: "bathroom", itemId: "PLB-003", quantity: "2" });
    result = addWorkSelection(result.selections, { scopeId: "bathroom", itemId: "EL-001", quantity: "0" });

    const estimate = calculateEstimate({ city: "batumi", selections: result.selections });
    expect(estimate.lines.map((line) => line.itemId)).toEqual(["DR-001", "PLB-003"]);
    expect(estimate.scopeSubtotals).toEqual({ bedroom: 80_000, bathroom: 60_000 });
    expect(estimate.categorySubtotals).toEqual({ doors: 80_000, plumbing: 60_000 });
    expect(estimate.totalTetri).toBe(140_000);
  });

  it("rejects unknown, inactive, duplicate, and missing-rate input", () => {
    const base = { scopeId: "room", quantity: "1", provenance: "manual", sourceItemIds: [] } as const;
    expect(() => calculateEstimate({ city: "tbilisi", selections: [{ ...base, itemId: "NOPE-999" }] })).toThrow("unknown_item");
    expect(() => calculateEstimate({ city: "tbilisi", selections: [{ ...base, itemId: "EL-005" }] })).toThrow("inactive_item");
    expect(() =>
      calculateEstimate({ city: "tbilisi", selections: [{ ...base, itemId: "DR-001" }, { ...base, itemId: "DR-001" }] }),
    ).toThrow("duplicate_selection");
    expect(() => calculateEstimate({ city: "tbilisi", selections: [{ ...base, itemId: "AR-001" }] })).toThrow("exchange_rate_required");
  });

  it("blocks completion when an overridden dependency quantity is too low", () => {
    const selections: WorkSelection[] = [
      { scopeId: "room", itemId: "FL-002", quantity: "20", provenance: "manual", sourceItemIds: [] },
      { scopeId: "room", itemId: "FL-005", quantity: "10", provenance: "automatic-overridden", sourceItemIds: ["FL-002"] },
    ];
    expect(() => calculateEstimate({ city: "tbilisi", selections })).toThrow("dependency_quantity_too_low");
  });

  it("combines room heating systems and re-derives sectional quantities", () => {
    const selections: WorkSelection[] = [
      { scopeId: "room", itemId: "HT-002", quantity: "1", provenance: "manual", sourceItemIds: [] },
      { scopeId: "room", itemId: "HT-006", quantity: "6", provenance: "manual", sourceItemIds: [] },
    ];
    const estimate = calculateEstimate({
      city: "tbilisi",
      selections,
      roomAreasByScope: { room: "10" },
    });

    expect(estimate.lines.map((line) => [line.itemId, line.quantity, line.totalTetri])).toEqual([
      ["HT-002", "7", 59_500],
      ["HT-006", "6", 90_000],
    ]);
    expect(estimate.categorySubtotals.heating).toBe(149_500);
  });

  it("calculates the four confirmed feedback-update items", () => {
    const selections: WorkSelection[] = [
      { scopeId: "bathroom", itemId: "HT-007", quantity: "2", provenance: "manual", sourceItemIds: [] },
      { scopeId: "bathroom", itemId: "PLB-015", quantity: "1", provenance: "manual", sourceItemIds: [] },
      { scopeId: "living", itemId: "DR-003", quantity: "3.2", provenance: "manual", sourceItemIds: [] },
    ];
    const estimate = calculateEstimate({ city: "tbilisi", selections });

    expect(estimate.lines.map((line) => [line.itemId, line.quantity, line.totalTetri])).toEqual([
      ["HT-007", "2", 36_000],
      ["PLB-015", "1", 55_000],
      ["DR-003", "3.2", 128_000],
    ]);
    expect(estimate.totalTetri).toBe(219_000);
  });

  it("calculates the confirmed stretch ceiling price", () => {
    const selections: WorkSelection[] = [
      { scopeId: "living", itemId: "CE-004", quantity: "8", provenance: "manual", sourceItemIds: [] },
    ];

    expect(calculateEstimate({ city: "tbilisi", selections }).lines[0]).toMatchObject({
      itemId: "CE-004",
      quantity: "8",
      totalTetri: 48_000,
    });
  });
});
