import { describe, expect, it } from "vitest";

import { calculatorReducer, createInitialCalculatorState } from "../../lib/calculator/state";

describe("calculator state", () => {
  it("hydrates valid hero query values and ignores invalid ones", () => {
    expect(createInitialCalculatorState({ area: "82.5", city: "batumi", condition: "old" }).project).toEqual({
      area: "82.5",
      city: "batumi",
      condition: "old",
    });
    expect(createInitialCalculatorState({ area: "-4", city: "rustavi", condition: "unknown" }).project).toEqual({
      area: "",
      city: "tbilisi",
      condition: "new",
    });
  });

  it("keeps design and architecture from being charged together", () => {
    let state = createInitialCalculatorState({ area: "100" });
    state = calculatorReducer(state, { type: "project/toggle-service", itemId: "AR-001", selected: true });
    expect(state.selections.map((line) => line.itemId)).toEqual(["AR-001"]);

    state = calculatorReducer(state, { type: "project/toggle-service", itemId: "DS-001", selected: true });
    expect(state.selections.map((line) => line.itemId)).toEqual(["DS-001"]);

    state = calculatorReducer(state, { type: "project/set", field: "area", value: "125" });
    expect(state.selections[0].quantity).toBe("125");
  });

  it("adds, edits, and removes stable room records and their scoped work", () => {
    let state = createInitialCalculatorState();
    state = calculatorReducer(state, { type: "room/add", roomId: "room-fixed", roomType: "bedroom" });
    expect(state.rooms[0]).toMatchObject({ id: "room-fixed", name: "", type: "bedroom", isWetRoom: false, floorArea: "", wallArea: "" });

    state = calculatorReducer(state, { type: "room/set", roomId: "room-fixed", field: "floorArea", value: "20" });
    state = { ...state, selections: [{ scopeId: "room-fixed", itemId: "FL-001", quantity: "20", provenance: "manual", sourceItemIds: [] }] };
    state = {
      ...state,
      needsReview: [{ scopeId: "room-fixed", category: "walls", code: "advise_walls" }],
      existingPlumbingPoints: { "room-fixed": ["PLB-008"] },
    };
    state = calculatorReducer(state, { type: "room/set", roomId: "room-fixed", field: "type", value: "other" });
    state = calculatorReducer(state, { type: "room/set", roomId: "room-fixed", field: "name", value: "Office" });
    expect(state.rooms[0]).toMatchObject({ id: "room-fixed", name: "Office", type: "other", floorArea: "20" });
    expect(state.selections).toContainEqual(expect.objectContaining({ scopeId: "room-fixed", itemId: "FL-001" }));

    state = calculatorReducer(state, { type: "room/remove", roomId: "room-fixed" });
    expect(state.rooms).toEqual([]);
    expect(state.selections).toEqual([]);
    expect(state.needsReview).toEqual([]);
    expect(state.existingPlumbingPoints).toEqual({});
  });

  it("stores wet-room classification separately from the room type", () => {
    let state = createInitialCalculatorState();
    state = calculatorReducer(state, { type: "room/add", roomId: "wc-fixed", roomType: "wc" });
    expect(state.rooms[0]).toMatchObject({ type: "wc", isWetRoom: true });

    state = calculatorReducer(state, { type: "room/set", roomId: "wc-fixed", field: "type", value: "other" });
    expect(state.rooms[0]).toMatchObject({ type: "other", isWetRoom: false });

    state = calculatorReducer(state, { type: "room/set", roomId: "wc-fixed", field: "isWetRoom", value: true });
    expect(state.rooms[0]).toMatchObject({ type: "other", isWetRoom: true });
  });

  it("replaces towel-rail variants while preserving other heating selections", () => {
    let state = createInitialCalculatorState();
    state = calculatorReducer(state, { type: "room/add", roomId: "wet-room", roomType: "wc" });
    state = calculatorReducer(state, { type: "room/set", roomId: "wet-room", field: "floorArea", value: "6" });
    state = calculatorReducer(state, { type: "heating/toggle", roomId: "wet-room", itemId: "HT-006", selected: true });
    state = calculatorReducer(state, { type: "heating/toggle", roomId: "wet-room", itemId: "HT-007", selected: true });
    state = calculatorReducer(state, { type: "heating/set-towel-quantity", roomId: "wet-room", itemId: "HT-007", quantity: "2" });
    state = calculatorReducer(state, { type: "heating/toggle", roomId: "wet-room", itemId: "HT-008", selected: true });

    expect(state.selections).toContainEqual(expect.objectContaining({ itemId: "HT-006" }));
    expect(state.selections).toContainEqual(expect.objectContaining({ itemId: "HT-008", quantity: "1" }));
    expect(state.selections.some((selection) => selection.itemId === "HT-007")).toBe(false);
  });

  it("keeps wizard navigation inside the approved nine steps", () => {
    let state = createInitialCalculatorState();
    state = calculatorReducer(state, { type: "step/set", step: 99 });
    expect(state.currentStep).toBe(8);
    state = calculatorReducer(state, { type: "step/set", step: -2 });
    expect(state.currentStep).toBe(0);
  });
});
