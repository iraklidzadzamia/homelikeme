import { describe, expect, it } from "vitest";

import {
  addWorkSelection,
  removeWorkSelection,
  resetAutomaticSelection,
  updateWorkSelection,
  type DependencyContext,
  type WorkSelection,
} from "../../lib/calculator/dependencies";

const room = "room-1";
const line = (result: { selections: readonly WorkSelection[] }, itemId: string, scopeId = room) =>
  result.selections.find((selection) => selection.scopeId === scopeId && selection.itemId === itemId);

describe("calculator dependency rules", () => {
  it("creates, synchronizes, overrides, resets, and removes FL-005 with Herringbone", () => {
    let result = addWorkSelection([], { scopeId: room, itemId: "FL-002", quantity: "20" });
    expect(line(result, "FL-005")).toMatchObject({
      quantity: "20",
      provenance: "automatic",
      sourceItemIds: ["FL-002"],
    });

    result = updateWorkSelection(result.selections, { scopeId: room, itemId: "FL-002", quantity: "22" });
    expect(line(result, "FL-005")?.quantity).toBe("22");

    result = updateWorkSelection(result.selections, { scopeId: room, itemId: "FL-005", quantity: "21" });
    expect(line(result, "FL-005")?.provenance).toBe("automatic-overridden");
    expect(result.notices).toContainEqual(expect.objectContaining({ code: "dependency_quantity_too_low", itemId: "FL-005" }));

    result = updateWorkSelection(result.selections, { scopeId: room, itemId: "FL-002", quantity: "24" });
    expect(line(result, "FL-005")?.quantity).toBe("21");

    result = resetAutomaticSelection(result.selections, { scopeId: room, itemId: "FL-005" });
    expect(line(result, "FL-005")).toMatchObject({ quantity: "24", provenance: "automatic" });

    result = removeWorkSelection(result.selections, { scopeId: room, itemId: "FL-002" });
    expect(line(result, "FL-005")).toBeUndefined();
  });

  it("preserves a manually changed FL-005 when Herringbone is removed", () => {
    let result = addWorkSelection([], { scopeId: room, itemId: "FL-002", quantity: "20" });
    result = updateWorkSelection(result.selections, { scopeId: room, itemId: "FL-005", quantity: "25" });
    result = removeWorkSelection(result.selections, { scopeId: room, itemId: "FL-002" });

    expect(line(result, "FL-005")).toMatchObject({ quantity: "25", provenance: "manual", sourceItemIds: [] });
  });

  it("never creates duplicate room/item lines", () => {
    let result = addWorkSelection([], { scopeId: room, itemId: "FL-002", quantity: "20" });
    result = addWorkSelection(result.selections, { scopeId: room, itemId: "FL-002", quantity: "25" });

    expect(result.selections.filter((selection) => selection.itemId === "FL-002")).toHaveLength(1);
    expect(result.selections.filter((selection) => selection.itemId === "FL-005")).toHaveLength(1);
  });

  it("prevents architecture double charging when design is selected", () => {
    let result = addWorkSelection([], { scopeId: "project", itemId: "AR-001", quantity: "100" });
    result = addWorkSelection(result.selections, { scopeId: "project", itemId: "DS-001", quantity: "100" });
    expect(line(result, "AR-001", "project")).toBeUndefined();

    result = addWorkSelection(result.selections, { scopeId: "project", itemId: "AR-001", quantity: "100" });
    expect(line(result, "AR-001", "project")).toBeUndefined();
    expect(result.notices).toContainEqual(expect.objectContaining({ code: "included_item_not_charged", itemId: "AR-001" }));
  });

  it("keeps ceiling finishes together when they cover different areas", () => {
    let result = addWorkSelection([], { scopeId: room, itemId: "CE-001", quantity: "8" });
    result = addWorkSelection(result.selections, { scopeId: room, itemId: "EL-003", quantity: "4" });
    result = addWorkSelection(result.selections, { scopeId: room, itemId: "CE-003", quantity: "4" });
    result = addWorkSelection(result.selections, { scopeId: room, itemId: "CE-004", quantity: "8" });

    expect(line(result, "CE-001")).toBeDefined();
    expect(line(result, "CE-003")).toBeDefined();
    expect(line(result, "CE-004")).toBeDefined();
    expect(line(result, "EL-003")).toMatchObject({ quantity: "4", provenance: "manual" });
  });

  it("adds one waterproofing line using the full wet-room floor and selected wall tile areas", () => {
    const context: DependencyContext = { wetZoneScopeIds: [room], roomFloorAreas: { [room]: "6" } };
    let result = addWorkSelection([], { scopeId: room, itemId: "FL-003", quantity: "8" }, context);
    result = addWorkSelection(result.selections, { scopeId: room, itemId: "WL-004", quantity: "12" }, context);

    expect(line(result, "WT-001")).toMatchObject({
      quantity: "18",
      provenance: "automatic",
      sourceItemIds: ["FL-003", "WL-004"],
    });
    expect(result.selections.filter((selection) => selection.itemId === "WT-001")).toHaveLength(1);
  });

  it("does not add waterproofing for the same finishes outside a wet room", () => {
    const context: DependencyContext = { wetZoneScopeIds: [], roomFloorAreas: { [room]: "6" } };
    let result = addWorkSelection([], { scopeId: room, itemId: "FL-004", quantity: "6" }, context);
    result = addWorkSelection(result.selections, { scopeId: room, itemId: "WL-005", quantity: "18" }, context);
    expect(line(result, "WT-001")).toBeUndefined();
  });

  it("keeps required waterproofing present after a removal attempt and preserves a manual adjustment", () => {
    const context: DependencyContext = { wetZoneScopeIds: [room], roomFloorAreas: { [room]: "6" } };
    let result = addWorkSelection([], { scopeId: room, itemId: "FL-004", quantity: "6" }, context);
    result = updateWorkSelection(result.selections, { scopeId: room, itemId: "WT-001", quantity: "5" }, context);
    expect(line(result, "WT-001")).toMatchObject({ quantity: "5", provenance: "automatic-overridden" });

    result = removeWorkSelection(result.selections, { scopeId: room, itemId: "WT-001" }, context);
    expect(line(result, "WT-001")).toMatchObject({ quantity: "6", provenance: "automatic" });
  });

  it("pairs panel labor and enclosure but leaves breaker counts explicit", () => {
    let result = addWorkSelection([], { scopeId: "project", itemId: "EL-006", quantity: "1" });
    expect(line(result, "EL-011", "project")).toMatchObject({ quantity: "1", provenance: "automatic" });
    expect(line(result, "EL-009", "project")).toBeUndefined();
    expect(line(result, "EL-010", "project")).toBeUndefined();

    result = removeWorkSelection(result.selections, { scopeId: "project", itemId: "EL-006" });
    expect(line(result, "EL-006", "project")).toBeUndefined();
    expect(line(result, "EL-011", "project")).toBeUndefined();
  });

  it("adds missing plumbing preparation but reuses an existing point", () => {
    let result = addWorkSelection([], { scopeId: room, itemId: "PLB-012", quantity: "1" });
    expect(line(result, "PLB-008")).toMatchObject({ quantity: "1", provenance: "automatic" });

    const context: DependencyContext = { existingPlumbingPoints: { [room]: ["PLB-008", "PLB-013"] } };
    result = addWorkSelection([], { scopeId: room, itemId: "PLB-012", quantity: "1" }, context);
    expect(line(result, "PLB-008")).toBeUndefined();

    result = addWorkSelection(result.selections, { scopeId: room, itemId: "PLB-014", quantity: "1" }, context);
    expect(line(result, "PLB-013")).toBeUndefined();
  });

  it("flags gypsum-board walls that still need a final finish", () => {
    const result = addWorkSelection([], { scopeId: room, itemId: "WL-003", quantity: "20" });
    expect(result.notices).toContainEqual(expect.objectContaining({ code: "wall_finish_required", itemId: "WL-003" }));
  });
});
