import { describe, expect, it } from "vitest";

import { addWorkSelection } from "../../lib/calculator/dependencies";
import {
  createEstimateSnapshot,
  parseEstimateSnapshot,
  serializeEstimateSnapshot,
} from "../../lib/calculator/snapshot";

const project = {
  area: "75",
  city: "tbilisi" as const,
  condition: "partially_renovated" as const,
};

describe("immutable estimate snapshots", () => {
  it("stores everything required to reproduce and render the estimate", () => {
    const selections = addWorkSelection([], { scopeId: "living", itemId: "FL-001", quantity: "20" }).selections;
    const snapshot = createEstimateSnapshot({
      calculationId: "calc_01",
      createdAt: "2026-08-13T10:00:00.000Z",
      locale: "ka",
      project,
      rooms: [{ id: "living", name: "მისაღები", type: "living", isWetRoom: false, floorArea: "20", wallArea: "45", ceilingArea: "20", perimeter: "18" }],
      selections,
      needsReview: [{ scopeId: "living", category: "walls", code: "advise_wall_finish" }],
    });

    expect(snapshot).toMatchObject({
      calculationId: "calc_01",
      createdAt: "2026-08-13T10:00:00.000Z",
      schemaVersion: 1,
      catalogVersion: "2026-08-26.v5",
      locale: "ka",
      project,
      totalTetri: 150_000,
    });
    expect(snapshot.lines[0]).toMatchObject({ itemId: "FL-001", unitPrice: 75, currency: "GEL", quantity: "20" });
    expect(snapshot.lines[0].label).toEqual({ ka: "ლამინატი", en: "Laminate", ru: "Ламинат" });
    expect(snapshot.rooms[0]).toMatchObject({ id: "living", isWetRoom: false });
    expect(snapshot.needsReview).toContainEqual(expect.objectContaining({ code: "demolition_manual_quote" }));
    expect(snapshot.needsReview).toContainEqual(expect.objectContaining({ code: "advise_wall_finish" }));
  });

  it("round-trips stored line prices without consulting the current catalogue", () => {
    const selections = addWorkSelection([], { scopeId: "living", itemId: "FL-001", quantity: "1" }).selections;
    const snapshot = createEstimateSnapshot({
      calculationId: "calc_02",
      createdAt: "2026-08-13T10:00:00.000Z",
      locale: "en",
      project: { ...project, condition: "new" },
      rooms: [],
      selections,
      needsReview: [],
    });
    const stored = JSON.parse(serializeEstimateSnapshot(snapshot));
    stored.lines[0].unitPrice = 12;
    stored.lines[0].totalTetri = 1_200;
    stored.totalTetri = 1_200;

    expect(parseEstimateSnapshot(JSON.stringify(stored)).lines[0].unitPrice).toBe(12);
    expect(parseEstimateSnapshot(JSON.stringify(stored)).totalTetri).toBe(1_200);
  });

  it("rejects malformed or unsupported snapshots", () => {
    expect(() => parseEstimateSnapshot("{}")) .toThrow("invalid_snapshot");
    expect(() => parseEstimateSnapshot(JSON.stringify({ schemaVersion: 999 }))).toThrow("unsupported_snapshot_version");
  });

  it("infers matching legacy room defaults as automatic and changed values as manual", () => {
    const base = createEstimateSnapshot({
      calculationId: "calc_legacy_area",
      createdAt: "2026-08-13T10:00:00.000Z",
      locale: "en",
      project: { ...project, condition: "new" },
      rooms: [
        { id: "automatic", name: "", type: "living", isWetRoom: false, floorArea: "20", wallArea: "60", ceilingArea: "20", perimeter: "" },
        { id: "manual", name: "", type: "bedroom", isWetRoom: false, floorArea: "10", wallArea: "28", ceilingArea: "9", perimeter: "" },
      ],
      selections: [],
      needsReview: [],
    });
    const legacy = JSON.parse(serializeEstimateSnapshot(base));
    for (const room of legacy.rooms) {
      delete room.wallAreaSource;
      delete room.ceilingAreaSource;
    }

    expect(parseEstimateSnapshot(JSON.stringify(legacy)).rooms).toEqual([
      expect.objectContaining({ id: "automatic", wallAreaSource: "automatic", ceilingAreaSource: "automatic" }),
      expect.objectContaining({ id: "manual", wallAreaSource: "manual", ceilingAreaSource: "manual" }),
    ]);
  });

  it("freezes room-derived heating metadata", () => {
    const snapshot = createEstimateSnapshot({
      calculationId: "calc_heat",
      createdAt: "2026-08-14T10:00:00.000Z",
      locale: "en",
      project: { ...project, condition: "new" },
      rooms: [{ id: "living", name: "Room 1", type: "living", isWetRoom: false, floorArea: "10", wallArea: "", ceilingArea: "", perimeter: "" }],
      selections: [{ scopeId: "living", itemId: "HT-002", quantity: "1", provenance: "manual", sourceItemIds: [] }],
      needsReview: [],
    });

    expect(snapshot.lines[0]).toMatchObject({
      itemId: "HT-002",
      quantity: "7",
      heating: { kind: "sections", roomArea: "10", coverageM2PerSection: "1.5", requiredSections: 7 },
    });
  });
});
