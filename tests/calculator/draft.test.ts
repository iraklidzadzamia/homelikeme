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
    const state = { ...createInitialCalculatorState({ area: "90", city: "batumi" }), currentStep: 8 };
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

  it("clears the local draft without affecting any server snapshot", () => {
    const storage = memoryStorage();
    saveCalculatorDraft(storage, createInitialCalculatorState());
    clearCalculatorDraft(storage);
    expect(loadCalculatorDraft(storage)).toEqual({ status: "empty" });
  });
});
