# Wet Room and Testing Feedback Update Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add independent wet-room classification, HT-007/HT-008 towel radiators, PLB-015, DR-003, and the confirmed wall-area helper while preserving all calculator outputs.

**Architecture:** Persist `isWetRoom` on each room and derive its default from room-type metadata, while all Heating eligibility consumes the boolean rather than a type string. Extend the catalogue-driven calculator for the new price items, with dedicated towel-rail normalization/validation because those items have mutually exclusive variants and editable integer quantities.

**Tech Stack:** TypeScript 5.9, React 19, Next.js 16, Vitest, Testing Library.

## Global Constraints

- Existing confirmed prices and dependencies remain unchanged.
- `HT-007 = 180 GEL/piece`; `HT-008 = 400 GEL/piece`; both are available only when `isWetRoom === true`.
- HT-007 and HT-008 are mutually exclusive in one room but combinable with HT-001–HT-006.
- Towel quantity defaults to 1 and must be a positive integer.
- `PLB-015 = 550 GEL/piece`; `DR-003 = 400 GEL/linear meter`.
- The wall-area helper appears only beside the main room wall-area input in Georgian and English.
- Server parsing and calculation must reject tampered wet-room/towel input.

---

### Task 1: Room model, migration, and localized room UX data

**Files:**
- Modify: `lib/calculator/types.ts`
- Modify: `lib/calculator/snapshot.ts`
- Modify: `lib/calculator/rooms.ts`
- Modify: `lib/calculator/state.ts`
- Modify: `lib/calculator/draft.ts`
- Modify: `lib/calculator/copy.ts`
- Test: `tests/calculator/rooms.test.ts`
- Test: `tests/calculator/state.test.ts`
- Test: `tests/calculator/draft.test.ts`
- Test: `tests/calculator/snapshot.test.ts`

**Interfaces:**
- Produces: `RoomType` including `wc`; `EstimateRoom.isWetRoom: boolean`; `defaultWetRoomClassification(type: RoomType): boolean`.

- [ ] **Step 1: Write failing model and migration tests**

```ts
expect(defaultWetRoomClassification("bathroom")).toBe(true);
expect(defaultWetRoomClassification("wc")).toBe(true);
expect(defaultWetRoomClassification("living")).toBe(false);
expect(addedRoom).toMatchObject({ type: "wc", isWetRoom: true });
expect(loadLegacyDraftRoom("bathroom").isWetRoom).toBe(true);
```

- [ ] **Step 2: Run focused tests and confirm failure**

Run: `npx vitest run tests/calculator/rooms.test.ts tests/calculator/state.test.ts tests/calculator/draft.test.ts tests/calculator/snapshot.test.ts`

- [ ] **Step 3: Implement the minimum room field, defaults, copy, and legacy normalization**

```ts
export type RoomType = "living" | "bedroom" | "kitchen" | "hall" | "bathroom" | "wc" | "balcony" | "storage" | "other";

export function defaultWetRoomClassification(type: RoomType): boolean {
  return type === "bathroom" || type === "wc";
}
```

- [ ] **Step 4: Re-run focused tests until green**

- [ ] **Step 5: Commit**

```bash
git add lib/calculator tests/calculator
git commit -m "feat: add independent wet room classification"
```

### Task 2: Catalogue and core towel-rail calculation rules

**Files:**
- Modify: `lib/calculator/catalog.ts`
- Modify: `lib/calculator/heating.ts`
- Modify: `lib/calculator/calculate.ts`
- Modify: `lib/calculator/dependencies.ts`
- Modify: `tests/calculator/fixtures/confirmed-prices.ts`
- Test: `tests/calculator/catalog.test.ts`
- Test: `tests/calculator/heating.test.ts`
- Test: `tests/calculator/calculate.test.ts`
- Test: `tests/calculator/dependencies.test.ts`

**Interfaces:**
- Produces: `HEATING_ITEM_IDS` through HT-008; `isTowelRailItemId`; quantity-aware `deriveHeatingSelection`; same-scope mutual exclusion.

- [ ] **Step 1: Add failing price, integer-quantity, and exclusivity tests**

```ts
expect(getCatalogItem("HT-007")).toMatchObject({ unit: "piece", price: 180 });
expect(getCatalogItem("HT-008")).toMatchObject({ unit: "piece", price: 400 });
expect(deriveHeatingSelection("HT-007", "", "2").quantity).toBe("2");
expect(() => deriveHeatingSelection("HT-008", "", "1.5")).toThrow("invalid_towel_quantity");
expect(selectTowelVariant(withStandard, "room", "HT-008")).not.toContainEqual(expect.objectContaining({ itemId: "HT-007" }));
```

- [ ] **Step 2: Run focused tests and confirm failure**

Run: `npx vitest run tests/calculator/catalog.test.ts tests/calculator/heating.test.ts tests/calculator/calculate.test.ts tests/calculator/dependencies.test.ts`

- [ ] **Step 3: Add HT-007, HT-008, PLB-015, and DR-003 to the active catalogue and bump `CATALOG_VERSION`**

- [ ] **Step 4: Implement towel derivation without room-area dependency and same-room variant replacement**

```ts
if (isTowelRailItemId(itemId)) {
  const quantity = explicitQuantity ?? "1";
  if (!isPositiveIntegerQuantity(quantity)) throw new RangeError("invalid_towel_quantity");
  return { quantity, meta: { kind: "piece", roomArea } };
}
```

- [ ] **Step 5: Re-run focused tests until green**

- [ ] **Step 6: Commit**

```bash
git add lib/calculator tests/calculator
git commit -m "feat: add confirmed calculator price items"
```

### Task 3: Server tamper protection and persisted estimate rules

**Files:**
- Modify: `lib/server/estimate-api.ts`
- Modify: `lib/calculator/snapshot.ts`
- Test: `tests/calculator/estimate-api.test.ts`
- Test: `tests/calculator/estimate-repository.test.ts`

**Interfaces:**
- Consumes: `EstimateRoom.isWetRoom`, `isTowelRailItemId`, Heating normalization.
- Produces: validated snapshots that cannot contain a towel rail in a dry room, both towel variants in one room, or fractional/non-positive towel quantity.

- [ ] **Step 1: Write failing tamper tests**

```ts
expect(parsePayload(dryRoomWithHT007)).toThrow("towel_rail_requires_wet_room");
expect(parsePayload(wetRoomWithBothVariants)).toThrow("exclusive_heating_variants");
expect(parsePayload(wetRoomWithFractionalQuantity)).toThrow("invalid_towel_quantity");
```

- [ ] **Step 2: Run focused tests and confirm failure**

Run: `npx vitest run tests/calculator/estimate-api.test.ts tests/calculator/estimate-repository.test.ts`

- [ ] **Step 3: Parse `isWetRoom`, build wet-zone context from the field, and enforce the three towel rules before snapshot creation**

- [ ] **Step 4: Re-run focused tests until green**

- [ ] **Step 5: Commit**

```bash
git add lib/server lib/calculator/snapshot.ts tests/calculator
git commit -m "fix: validate wet room heating estimates"
```

### Task 4: Room editor and wall-area helper

**Files:**
- Modify: `components/calculator/steps/RoomsStep.tsx`
- Modify: `components/calculator/calculator.module.css`
- Modify: `lib/calculator/copy.ts`
- Test: `tests/calculator/room-management.test.tsx`

**Interfaces:**
- Consumes: `RoomType`, `EstimateRoom.isWetRoom`, localized helper copy.

- [ ] **Step 1: Write failing Georgian and English UI tests**

```ts
expect(screen.getByText(/total wall area is often roughly three times/i)).toBeTruthy();
expect(screen.getAllByText(/total wall area is often roughly three times/i)).toHaveLength(1);
expect(screen.getByRole("button", { name: "Add room: WC / additional wet room" })).toBeTruthy();
```

- [ ] **Step 2: Run the component test and confirm failure**

Run: `npx vitest run tests/calculator/room-management.test.tsx`

- [ ] **Step 3: Render WC controls, the custom-room wet classification, and one accessible expandable/info helper beside `wallArea`**

- [ ] **Step 4: Re-run the component test until green**

- [ ] **Step 5: Commit**

```bash
git add components/calculator lib/calculator/copy.ts tests/calculator/room-management.test.tsx
git commit -m "feat: improve wet room and wall area UX"
```

### Task 5: Heating UI and quantity interaction

**Files:**
- Modify: `components/calculator/steps/HeatingStep.tsx`
- Modify: `components/calculator/calculator.module.css`
- Modify: `lib/calculator/state.ts`
- Modify: `components/calculator/CalculatorApp.tsx`
- Test: `tests/calculator/heating-step.test.tsx`
- Test: `tests/calculator/state.test.ts`

**Interfaces:**
- Produces: wet-room-only towel variant group and `heating/set-towel-quantity` action.

- [ ] **Step 1: Write failing visibility, exclusivity, combination, and quantity tests**

```ts
expect(within(bedroom).queryByText(/heated towel rail/i)).toBeNull();
expect(within(wc).getByText(/heated towel rail/i)).toBeTruthy();
await user.click(standard);
await user.click(decorative);
expect(standard).not.toBeChecked();
expect(underfloor).toBeChecked();
expect(quantity).toHaveValue(1);
```

- [ ] **Step 2: Run focused tests and confirm failure**

Run: `npx vitest run tests/calculator/heating-step.test.tsx tests/calculator/state.test.ts`

- [ ] **Step 3: Filter towel items by `isWetRoom`, group variants, implement replacement and positive-integer input**

- [ ] **Step 4: Re-run focused tests until green**

- [ ] **Step 5: Commit**

```bash
git add components/calculator lib/calculator tests/calculator
git commit -m "feat: add wet room towel rail controls"
```

### Task 6: Estimate outputs, consolidated specification, and full verification

**Files:**
- Modify: `tests/calculator/outputs.test.ts`
- Modify: `tests/calculator/result.test.tsx`
- Modify: `tests/calculator/public-estimate.test.tsx`
- Modify: `docs/briefs/2026-08-12-renovation-calculator-working-spec.md`

**Interfaces:**
- Consumes: catalogue-driven estimate lines and persisted room classification.

- [ ] **Step 1: Write failing output assertions for HT-007/HT-008, PLB-015, DR-003, localized units, totals, and boiler exclusion**

```ts
expect(document).toContain("2 piece × GEL 180 = GEL 360");
expect(whatsapp).toContain("Sliding glass partition");
expect(result).toContain("Built-in washbasin");
```

- [ ] **Step 2: Run output tests and confirm failure**

Run: `npx vitest run tests/calculator/outputs.test.ts tests/calculator/result.test.tsx tests/calculator/public-estimate.test.tsx`

- [ ] **Step 3: Make only the output/copy changes required by failing tests and merge all confirmed rules into the working specification**

- [ ] **Step 4: Run complete automated verification**

```bash
npm test
npx tsc --noEmit
npm run build
npm run build:vercel
```

- [ ] **Step 5: Run desktop and 390 px browser walkthroughs in Georgian and English, including WC creation, towel variant replacement, final estimate, print/PDF view, and WhatsApp link; confirm no console errors**

- [ ] **Step 6: Commit**

```bash
git add docs/briefs tests/calculator lib components
git commit -m "test: verify renovation feedback update"
```

## Self-review

- Every confirmed item and rule from Testing Feedback Update #2 and the clarification has a task.
- No new price or business formula is inferred.
- `isWetRoom` is persisted and server-validated; Heating never depends on `room.type === "bathroom"`.
- The plan contains no deferred placeholders.
