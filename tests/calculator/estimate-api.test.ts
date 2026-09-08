import { describe, expect, it, vi } from "vitest";

import {
  MAX_ESTIMATE_BODY_BYTES,
  handleCreateEstimate,
  handleGetEstimate,
  type EstimateApiDependencies,
  type EstimateCreatePayload,
} from "../../lib/server/estimate-api";
import type { EstimateSnapshot } from "../../lib/calculator/snapshot";
import { POST as fallbackPost } from "../../app/api/estimates/route";
import { GET as fallbackGet } from "../../app/api/estimates/[id]/route";

const payload: EstimateCreatePayload & { totalTetri: number; contact: { phone: string } } = {
  locale: "en",
  project: { area: "20", city: "tbilisi", condition: "new" },
  rooms: [],
  selections: [{ scopeId: "project", itemId: "AR-001", quantity: "20", provenance: "manual", sourceItemIds: [] }],
  needsReview: [],
  existingPlumbingPoints: {},
  totalTetri: 1,
  contact: { phone: "secret" },
};

function dependencies() {
  const stored = new Map<string, EstimateSnapshot>();
  const deps: EstimateApiDependencies = {
    repository: {
      insert: vi.fn(async (snapshot: EstimateSnapshot) => { stored.set(snapshot.calculationId, snapshot); }),
      findById: vi.fn(async (id: string) => stored.get(id) ?? null),
    },
    getOfficialRate: vi.fn(async () => ({
      gelPerUsd: "2.6281",
      source: "National Bank of Georgia",
      sourceUrl: "https://nbg.gov.ge/",
      retrievedAt: "2026-08-13T10:00:00.000Z",
      validFor: "2026-08-13",
    })),
    createId: () => "est_0123456789abcdefghijklmnop",
    now: () => "2026-08-13T10:00:00.000Z",
  };
  return { deps, stored };
}

describe("estimate sharing API", () => {
  it("recalculates server-side, stores one canonical snapshot, and ignores client totals/contact", async () => {
    const { deps, stored } = dependencies();
    const request = new Request("https://homelikeme.ge/api/estimates", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });

    const response = await handleCreateEstimate(request, deps);
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: "est_0123456789abcdefghijklmnop",
      url: "https://homelikeme.ge/en/estimate/est_0123456789abcdefghijklmnop",
    });
    const snapshot = stored.get("est_0123456789abcdefghijklmnop")!;
    expect(snapshot.totalTetri).toBe(52_562);
    expect(snapshot.exchangeRate?.gelPerUsd).toBe("2.6281");
    expect(snapshot).not.toHaveProperty("contact");
    expect(deps.repository.insert).toHaveBeenCalledTimes(1);
  });

  it("accepts Russian estimates and returns the matching localized URL", async () => {
    const { deps } = dependencies();
    const response = await handleCreateEstimate(
      new Request("https://homelikeme.vercel.app/api/estimates", { method: "POST", body: JSON.stringify({ ...payload, locale: "ru" }) }),
      deps,
    );

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: "est_0123456789abcdefghijklmnop",
      url: "https://homelikeme.vercel.app/ru/estimate/est_0123456789abcdefghijklmnop",
    });
  });

  it("freezes an official USD rate even for a GEL-only estimate", async () => {
    const { deps, stored } = dependencies();
    const request = new Request("https://homelikeme.ge/api/estimates", {
      method: "POST",
      body: JSON.stringify({ ...payload, selections: [{ scopeId: "project", itemId: "EL-006", quantity: "1", provenance: "manual", sourceItemIds: [] }] }),
    });
    expect((await handleCreateEstimate(request, deps)).status).toBe(201);
    expect(deps.getOfficialRate).toHaveBeenCalledTimes(1);
    expect(stored.get("est_0123456789abcdefghijklmnop")?.exchangeRate?.gelPerUsd).toBe("2.6281");
  });

  it("re-derives room heating and freezes its calculation metadata", async () => {
    const { deps, stored } = dependencies();
    const heatingPayload: EstimateCreatePayload = {
      locale: "en",
      project: { area: "20", city: "tbilisi", condition: "new" },
      rooms: [{ id: "bedroom-1", name: "", type: "bedroom", isWetRoom: false, floorArea: "10", wallArea: "", ceilingArea: "", perimeter: "" }],
      selections: [{ scopeId: "bedroom-1", itemId: "HT-002", quantity: "1", provenance: "manual", sourceItemIds: [] }],
      needsReview: [],
      existingPlumbingPoints: {},
    };

    const response = await handleCreateEstimate(
      new Request("https://homelikeme.ge/api/estimates", { method: "POST", body: JSON.stringify(heatingPayload) }),
      deps,
    );
    expect(response.status).toBe(201);
    const snapshot = stored.get("est_0123456789abcdefghijklmnop")!;
    expect(snapshot.lines[0]).toMatchObject({
      itemId: "HT-002",
      quantity: "7",
      totalTetri: 59_500,
      heating: { kind: "sections", roomArea: "10", coverageM2PerSection: "1.5", requiredSections: 7 },
    });
    expect(deps.getOfficialRate).toHaveBeenCalledTimes(1);
  });

  it("rejects orphan, unmeasurable, oversized, and unknown-type heating rooms", async () => {
    const baseHeatingPayload: EstimateCreatePayload = {
      locale: "en",
      project: { area: "20", city: "tbilisi", condition: "new" },
      rooms: [{ id: "bedroom-1", name: "", type: "bedroom", isWetRoom: false, floorArea: "10", wallArea: "", ceilingArea: "", perimeter: "" }],
      selections: [{ scopeId: "bedroom-1", itemId: "HT-006", quantity: "6", provenance: "manual", sourceItemIds: [] }],
      needsReview: [],
      existingPlumbingPoints: {},
    };
    const cases = [
      [{ ...baseHeatingPayload, selections: [{ ...baseHeatingPayload.selections[0], scopeId: "missing-room" }] }, "orphan_heating_scope"],
      [{ ...baseHeatingPayload, rooms: [{ ...baseHeatingPayload.rooms[0], floorArea: "" }] }, "room_area_required"],
      [{ ...baseHeatingPayload, selections: [{ ...baseHeatingPayload.selections[0], quantity: "11" }] }, "heated_area_exceeds_room"],
      [{ ...baseHeatingPayload, rooms: [{ ...baseHeatingPayload.rooms[0], type: "garage" }] }, "invalid_estimate_input"],
    ];

    for (const [invalid, expectedError] of cases) {
      const { deps } = dependencies();
      const response = await handleCreateEstimate(
        new Request("https://homelikeme.ge/api/estimates", { method: "POST", body: JSON.stringify(invalid) }),
        deps,
      );
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: expectedError });
      expect(deps.repository.insert).not.toHaveBeenCalled();
    }
  });

  it("requires an explicit wet-room classification in API room payloads", async () => {
    const { deps } = dependencies();
    const roomWithoutClassification = {
      locale: "en",
      project: { area: "20", city: "tbilisi", condition: "new" },
      rooms: [{ id: "bathroom", name: "", type: "bathroom", floorArea: "6", wallArea: "", ceilingArea: "", perimeter: "" }],
      selections: [],
      needsReview: [],
      existingPlumbingPoints: {},
    };
    const response = await handleCreateEstimate(
      new Request("https://homelikeme.ge/api/estimates", { method: "POST", body: JSON.stringify(roomWithoutClassification) }),
      deps,
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_estimate_input" });
  });

  it("accepts a towel rail only in independently classified wet rooms", async () => {
    const { deps, stored } = dependencies();
    const wetRoomPayload: EstimateCreatePayload = {
      locale: "en",
      project: { area: "12", city: "tbilisi", condition: "new" },
      rooms: [{ id: "sauna", name: "Sauna", type: "other", isWetRoom: true, floorArea: "", wallArea: "", ceilingArea: "", perimeter: "" }],
      selections: [{ scopeId: "sauna", itemId: "HT-007", quantity: "2", provenance: "manual", sourceItemIds: [] }],
      needsReview: [],
      existingPlumbingPoints: {},
    };
    const response = await handleCreateEstimate(
      new Request("https://homelikeme.ge/api/estimates", { method: "POST", body: JSON.stringify(wetRoomPayload) }),
      deps,
    );
    expect(response.status).toBe(201);
    expect(stored.get("est_0123456789abcdefghijklmnop")?.lines[0]).toMatchObject({ itemId: "HT-007", quantity: "2", totalTetri: 36_000 });
  });

  it("rejects invalid wet-room towel combinations and quantities", async () => {
    const room = { id: "room-1", name: "", type: "living", isWetRoom: false, floorArea: "10", wallArea: "", ceilingArea: "", perimeter: "" };
    const base: EstimateCreatePayload = {
      locale: "en",
      project: { area: "10", city: "tbilisi", condition: "new" },
      rooms: [room],
      selections: [{ scopeId: room.id, itemId: "HT-007", quantity: "1", provenance: "manual", sourceItemIds: [] }],
      needsReview: [],
      existingPlumbingPoints: {},
    };
    const cases: [EstimateCreatePayload, string][] = [
      [base, "towel_rail_requires_wet_room"],
      [{ ...base, rooms: [{ ...room, type: "bathroom", isWetRoom: true }], selections: [
        { ...base.selections[0], itemId: "HT-007" },
        { ...base.selections[0], itemId: "HT-008" },
      ] }, "exclusive_heating_variants"],
      [{ ...base, rooms: [{ ...room, type: "bathroom", isWetRoom: true }], selections: [{ ...base.selections[0], quantity: "1.5" }] }, "invalid_towel_quantity"],
      [{ ...base, rooms: [{ ...room, type: "bathroom", isWetRoom: true }], selections: [{ ...base.selections[0], quantity: "0" }] }, "invalid_towel_quantity"],
    ];

    for (const [invalid, expectedError] of cases) {
      const { deps } = dependencies();
      const response = await handleCreateEstimate(
        new Request("https://homelikeme.ge/api/estimates", { method: "POST", body: JSON.stringify(invalid) }),
        deps,
      );
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: expectedError });
    }
  });

  it("rejects a wet-room flag that contradicts a standard room type", async () => {
    const invalidRoomTypes = [
      { id: "living", name: "", type: "living", isWetRoom: true, floorArea: "10", wallArea: "", ceilingArea: "", perimeter: "" },
      { id: "bathroom", name: "", type: "bathroom", isWetRoom: false, floorArea: "6", wallArea: "", ceilingArea: "", perimeter: "" },
    ];
    for (const room of invalidRoomTypes) {
      const { deps } = dependencies();
      const response = await handleCreateEstimate(
        new Request("https://homelikeme.ge/api/estimates", { method: "POST", body: JSON.stringify({ ...payload, rooms: [room], selections: [] }) }),
        deps,
      );
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "invalid_wet_room_classification" });
    }
  });

  it("fails clearly when the official rate or durable binding is unavailable", async () => {
    const { deps } = dependencies();
    deps.getOfficialRate = vi.fn().mockRejectedValue(new RangeError("invalid_nbg_rate"));
    const response = await handleCreateEstimate(
      new Request("https://homelikeme.ge/api/estimates", { method: "POST", body: JSON.stringify(payload) }),
      deps,
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "official_exchange_rate_unavailable" });
    expect((await fallbackPost()).status).toBe(503);
    expect((await fallbackGet()).status).toBe(503);
  });

  it("rejects oversized, unknown, and inactive input instead of trusting it", async () => {
    const { deps } = dependencies();
    const oversized = new Request("https://homelikeme.ge/api/estimates", {
      method: "POST",
      headers: { "content-length": String(MAX_ESTIMATE_BODY_BYTES + 1) },
      body: JSON.stringify(payload),
    });
    expect((await handleCreateEstimate(oversized, deps)).status).toBe(413);

    for (const itemId of ["NOPE-001", "EL-005"]) {
      const request = new Request("https://homelikeme.ge/api/estimates", {
        method: "POST",
        body: JSON.stringify({ ...payload, selections: [{ scopeId: "project", itemId, quantity: "1", provenance: "manual", sourceItemIds: [] }] }),
      });
      expect((await handleCreateEstimate(request, deps)).status).toBe(400);
    }
  });

  it("rejects invalid quantity-source metadata", async () => {
    const { deps } = dependencies();
    const response = await handleCreateEstimate(
      new Request("https://homelikeme.ge/api/estimates", {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          selections: [{ ...payload.selections[0], quantitySource: "guessed" }],
        }),
      }),
      deps,
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_estimate_input" });
  });

  it("accepts split ceiling finishes and rejects over-allocation", async () => {
    const room = { id: "living", name: "", type: "living", isWetRoom: false, floorArea: "20", wallArea: "", ceilingArea: "20", perimeter: "" } as const;
    const ceilingPayload: EstimateCreatePayload = {
      locale: "en",
      project: { area: "20", city: "tbilisi", condition: "new" },
      rooms: [room],
      selections: [
        { scopeId: room.id, itemId: "CE-001", quantity: "12", provenance: "manual", sourceItemIds: [] },
        { scopeId: room.id, itemId: "CE-004", quantity: "8", provenance: "manual", sourceItemIds: [] },
      ],
      needsReview: [],
      existingPlumbingPoints: {},
    };

    const accepted = dependencies();
    expect((await handleCreateEstimate(
      new Request("https://homelikeme.ge/api/estimates", { method: "POST", body: JSON.stringify(ceilingPayload) }),
      accepted.deps,
    )).status).toBe(201);

    const rejected = dependencies();
    const response = await handleCreateEstimate(
      new Request("https://homelikeme.ge/api/estimates", {
        method: "POST",
        body: JSON.stringify({ ...ceilingPayload, selections: ceilingPayload.selections.map((selection) => ({ ...selection, quantity: "20" })) }),
      }),
      rejected.deps,
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "ceiling_area_exceeded" });
  });

  it("accepts PLB-012 only in a kitchen scope", async () => {
    const kitchenSinkPayload: EstimateCreatePayload = {
      locale: "en",
      project: { area: "20", city: "tbilisi", condition: "new" },
      rooms: [{ id: "room", name: "", type: "kitchen", isWetRoom: false, floorArea: "10", wallArea: "", ceilingArea: "", perimeter: "" }],
      selections: [{ scopeId: "room", itemId: "PLB-012", quantity: "1", provenance: "manual", sourceItemIds: [] }],
      needsReview: [],
      existingPlumbingPoints: {},
    };
    const accepted = dependencies();
    expect((await handleCreateEstimate(
      new Request("https://homelikeme.ge/api/estimates", { method: "POST", body: JSON.stringify(kitchenSinkPayload) }),
      accepted.deps,
    )).status).toBe(201);

    const rejected = dependencies();
    const response = await handleCreateEstimate(
      new Request("https://homelikeme.ge/api/estimates", {
        method: "POST",
        body: JSON.stringify({ ...kitchenSinkPayload, rooms: [{ ...kitchenSinkPayload.rooms[0], type: "living" }] }),
      }),
      rejected.deps,
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "plb_012_requires_kitchen" });
  });

  it("returns public snapshots by opaque ID and distinguishes invalid/missing IDs", async () => {
    const { deps } = dependencies();
    await handleCreateEstimate(new Request("https://homelikeme.ge/api/estimates", { method: "POST", body: JSON.stringify(payload) }), deps);

    const found = await handleGetEstimate("est_0123456789abcdefghijklmnop", deps);
    expect(found.status).toBe(200);
    expect((await found.json()).calculationId).toBe("est_0123456789abcdefghijklmnop");
    expect((await handleGetEstimate("../secret", deps)).status).toBe(400);
    expect((await handleGetEstimate("est_abcdefghijklmnopqrstuvwxyz", deps)).status).toBe(404);
  });
});
