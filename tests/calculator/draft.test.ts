import { describe, expect, it } from "vitest";

import { clearCalculatorDraft, loadCalculatorDraft, saveCalculatorDraft } from "../../lib/calculator/draft";
import { createInitialCalculatorState } from "../../lib/calculator/state";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}

describe("calculator device-local draft", () => {
  it("round-trips a valid schema-versioned draft", () => {
    const storage = memoryStorage();
    const state = {
      ...createInitialCalculatorState({ area: "90", city: "batumi" }),
      currentStep: 8,
      selections: [{ scopeId: "room", itemId: "PL-001", quantity: "12.7", provenance: "manual" as const, sourceItemIds: [], quantitySource: "automatic" as const }],
    };
    saveCalculatorDraft(storage, state);
    expect(loadCalculatorDraft(storage)).toEqual({ status: "loaded", state });
  });

  it("distinguishes malformed and incompatible drafts", () => {
    const malformed = memoryStorage();
    malformed.setItem("homelikeme:renovation-calculator:draft", "not json");
    expect(loadCalculatorDraft(malformed)).toEqual({ status: "invalid" });

    const incompatible = memoryStorage();
    incompatible.setItem("homelikeme:renovation-calculator:draft", JSON.stringify({ schemaVersion: 999, state: {} }));
    expect(loadCalculatorDraft(incompatible)).toEqual({ status: "incompatible" });

    const damaged = memoryStorage();
    const state = createInitialCalculatorState();
    damaged.setItem("homelikeme:renovation-calculator:draft", JSON.stringify({
      schemaVersion: state.schemaVersion,
      state: { ...state, rooms: [null] },
    }));
    expect(loadCalculatorDraft(damaged)).toEqual({ status: "invalid" });
  });

  it("migrates legacy rooms that do not contain wet-room classification", () => {
    const storage = memoryStorage();
    const state = createInitialCalculatorState();
    storage.setItem("homelikeme:renovation-calculator:draft", JSON.stringify({
      schemaVersion: state.schemaVersion,
      state: {
        ...state,
        rooms: [
          { id: "bathroom", name: "", type: "bathroom", floorArea: "6", wallArea: "", ceilingArea: "", perimeter: "" },
          { id: "living", name: "", type: "living", floorArea: "20", wallArea: "", ceilingArea: "", perimeter: "" },
        ],
      },
    }));

    const loaded = loadCalculatorDraft(storage);
    expect(loaded.status).toBe("loaded");
    if (loaded.status !== "loaded") return;
    expect(loaded.state.rooms).toEqual([
      expect.objectContaining({ id: "bathroom", isWetRoom: true }),
      expect.objectContaining({ id: "living", isWetRoom: false }),
    ]);
  });

  it("keeps matching legacy wall and ceiling defaults automatic", () => {
    const storage = memoryStorage();
    const state = createInitialCalculatorState();
    storage.setItem("homelikeme:renovation-calculator:draft", JSON.stringify({
      schemaVersion: state.schemaVersion,
      state: {
        ...state,
        rooms: [{ id: "living", name: "", type: "living", isWetRoom: false, floorArea: "20", wallArea: "60", ceilingArea: "20", perimeter: "" }],
      },
    }));

    const loaded = loadCalculatorDraft(storage);
    expect(loaded.status).toBe("loaded");
    if (loaded.status !== "loaded") return;
    expect(loaded.state.rooms[0]).toMatchObject({ wallAreaSource: "automatic", ceilingAreaSource: "automatic" });
  });

  it("clears the local draft without affecting any server snapshot", () => {
    const storage = memoryStorage();
    saveCalculatorDraft(storage, createInitialCalculatorState());
    clearCalculatorDraft(storage);
    expect(loadCalculatorDraft(storage)).toEqual({ status: "empty" });
  });
});
