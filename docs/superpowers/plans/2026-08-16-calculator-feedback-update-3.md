# Calculator Feedback Update #3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve room-area entry, automatically estimate skirting quantities with safe manual overrides, add the stretch-ceiling item and ceiling-area allocation validation, and restrict the kitchen-sink package to kitchens.

**Architecture:** Keep the existing reducer-driven calculator and add small pure helpers for item relevance, skirting geometry, and ceiling allocation. Persist quantity-source metadata with selections so room geometry synchronizes only untouched automatic estimates, while the client and estimate API share the same business validation rules.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library, Vinext/Vite, Next.js 16, immutable estimate snapshots, Vercel.

## Global Constraints

- Keep the compact room manager and only one expanded room-details editor at a time.
- `PL-001 = 15 GEL/linear meter`; `PL-002 = 40 GEL/linear meter`.
- Automatic skirting formula without exact perimeter: `4 × sqrt(room_area)`, rounded to one decimal place.
- Manual skirting quantities must never be overwritten by later room geometry changes.
- `CE-004 = 60 GEL/m²`, including standard material, profiles/installation materials, installation, and labor.
- `sum(CE-001, CE-002, CE-003, CE-004 selected areas) <= room ceiling area`.
- `PLB-012 = 650 GEL/piece` and is available only in a `kitchen` room.
- Do not invent restrictions for any other Price Item.
- Georgian and English output must remain equivalent.
- Historical drafts and immutable snapshots without new optional metadata must remain readable.

---

### Task 1: Inline room-area card UX

**Files:**
- Modify: `lib/calculator/copy.ts`
- Modify: `components/calculator/steps/RoomsStep.tsx`
- Modify: `components/calculator/calculator.module.css`
- Test: `tests/calculator/project-rooms.test.tsx`
- Test: `tests/calculator/work-steps.test.tsx`

**Interfaces:**
- Consumes: `CalculatorAction` action `{ type: "room/set"; field: "floorArea"; value: string }`.
- Produces: `copy.rooms.area`, `copy.rooms.details`, and an always-visible input labelled `${displayName} — ${copy.rooms.area}`.

- [ ] **Step 1: Write failing component tests**

```tsx
await user.click(screen.getByRole("button", { name: "Add room: Bedroom" }));
expect(screen.getByLabelText("Bedroom — Area")).toBeTruthy();
expect(screen.getByRole("button", { name: "Room details: Bedroom" })).toBeTruthy();
expect(screen.queryByRole("button", { name: "Edit: Bedroom" })).toBeNull();
await user.type(screen.getByLabelText("Bedroom — Area"), "24");
expect((screen.getByLabelText("Bedroom — Area") as HTMLInputElement).value).toBe("24");
```

Add the equivalent Georgian assertions for `ფართობი` and `ოთახის დეტალები` and update work-step setup helpers to use the inline input.

- [ ] **Step 2: Run the focused tests and verify RED**

Run: `npx vitest run tests/calculator/project-rooms.test.tsx tests/calculator/work-steps.test.tsx`

Expected: failures because the inline area input and new CTA copy do not exist.

- [ ] **Step 3: Implement the card structure**

Add bilingual copy:

```ts
area: "ფართობი",
details: "ოთახის დეტალები",
// English
area: "Area",
details: "Room details",
```

Render the floor-area number input inside `roomSummary`, keep `m²` visible, use `aria-label={`${displayName} — ${copy.rooms.area}`}`, rename the expand button to the details copy, and change the expanded-field loop to:

```ts
(["wallArea", "ceilingArea", "perimeter"] as const)
```

Add responsive styles so the inline input remains readable at 390 px without horizontal overflow.

- [ ] **Step 4: Run the focused tests and verify GREEN**

Run: `npx vitest run tests/calculator/project-rooms.test.tsx tests/calculator/work-steps.test.tsx`

Expected: both files pass.

- [ ] **Step 5: Commit the room UX**

```bash
git add lib/calculator/copy.ts components/calculator/steps/RoomsStep.tsx components/calculator/calculator.module.css tests/calculator/project-rooms.test.tsx tests/calculator/work-steps.test.tsx
git commit -m "feat: show room area directly on cards"
```

### Task 2: Automatic skirting estimate and manual override

**Files:**
- Create: `lib/calculator/skirting.ts`
- Modify: `lib/calculator/dependencies.ts`
- Modify: `lib/calculator/state.ts`
- Modify: `lib/calculator/draft.ts`
- Modify: `lib/server/estimate-api.ts`
- Modify: `components/calculator/steps/RoomWorkStep.tsx`
- Modify: `lib/calculator/copy.ts`
- Test: `tests/calculator/skirting.test.ts`
- Test: `tests/calculator/state.test.ts`
- Test: `tests/calculator/work-steps.test.tsx`
- Test: `tests/calculator/draft.test.ts`

**Interfaces:**
- Produces: `type QuantitySource = "automatic" | "manual"`; optional `WorkSelection.quantitySource?: QuantitySource`.
- Produces: `estimateSkirtingQuantity({ floorArea, perimeter }): string`.
- Produces: `syncAutomaticSkirtingSelections(selections, room): readonly WorkSelection[]`.

- [ ] **Step 1: Write failing pure-function and reducer tests**

```ts
expect(estimateSkirtingQuantity({ floorArea: "10", perimeter: "" })).toBe("12.7");
expect(estimateSkirtingQuantity({ floorArea: "10", perimeter: "18" })).toBe("18");
```

Reducer coverage must assert:

```ts
expect(selection).toMatchObject({ itemId: "PL-001", quantity: "12.7", quantitySource: "automatic" });
// After floor area becomes 16:
expect(selection.quantity).toBe("16");
// After user enters 17.5 and area later becomes 25:
expect(selection).toMatchObject({ quantity: "17.5", quantitySource: "manual" });
```

- [ ] **Step 2: Run focused tests and verify RED**

Run: `npx vitest run tests/calculator/skirting.test.ts tests/calculator/state.test.ts tests/calculator/work-steps.test.tsx tests/calculator/draft.test.ts`

Expected: missing helper/type behavior and old `1` default fail.

- [ ] **Step 3: Implement the geometry helper**

Use decimal-safe input parsing and one-decimal formatting:

```ts
export function estimateSkirtingQuantity({ floorArea, perimeter }: SkirtingGeometry): string {
  const exact = positiveQuantity(perimeter);
  if (exact !== undefined) return formatScaled(exact);
  const area = positiveQuantity(floorArea);
  if (area === undefined) throw new RangeError("room_area_required");
  return (Math.round(4 * Math.sqrt(area / 1_000) * 10) / 10).toFixed(1).replace(/\.0$/, "");
}
```

Only `PL-001` and `PL-002` use this helper.

- [ ] **Step 4: Persist source metadata and synchronize automatic lines**

Extend `WorkSelection`:

```ts
export type QuantitySource = "automatic" | "manual";
quantitySource?: QuantitySource;
```

On skirting selection, set the estimate with `quantitySource: "automatic"`. On `selection/set`, mark skirting as `manual`. On `room/set` for `floorArea` or `perimeter`, recompute only selected skirting lines whose source is still automatic. Draft/API parsers accept missing metadata and validate present metadata.

- [ ] **Step 5: Implement selected-item helper UI**

Show for selected `PL-001/PL-002`:

```text
KA: რაოდენობა ავტომატურადაა შეფასებული ოთახის ფართობის მიხედვით. თუ ზუსტი ზომა იცით, შეგიძლიათ შეცვალოთ.
EN: This quantity is estimated automatically from the room area. If you know the exact measurement, you can change it.
```

The quantity input remains editable. Do not show this helper for moulding, acoustic panels, or the sliding glass partition.

- [ ] **Step 6: Run focused tests and verify GREEN**

Run: `npx vitest run tests/calculator/skirting.test.ts tests/calculator/state.test.ts tests/calculator/work-steps.test.tsx tests/calculator/draft.test.ts`

Expected: all focused tests pass.

- [ ] **Step 7: Commit skirting assistance**

```bash
git add lib/calculator/skirting.ts lib/calculator/dependencies.ts lib/calculator/state.ts lib/calculator/draft.ts lib/server/estimate-api.ts components/calculator/steps/RoomWorkStep.tsx lib/calculator/copy.ts tests/calculator/skirting.test.ts tests/calculator/state.test.ts tests/calculator/work-steps.test.tsx tests/calculator/draft.test.ts
git commit -m "feat: estimate skirting quantities from room geometry"
```

### Task 3: Stretch ceiling and shared allocation validation

**Files:**
- Modify: `lib/calculator/catalog.ts`
- Modify: `tests/calculator/fixtures/confirmed-prices.ts`
- Modify: `lib/calculator/dependencies.ts`
- Modify: `lib/calculator/validation.ts`
- Modify: `lib/server/estimate-api.ts`
- Modify: `components/calculator/CalculatorApp.tsx`
- Modify: `components/calculator/steps/CeilingsStep.tsx`
- Modify: `components/calculator/steps/RoomWorkStep.tsx`
- Modify: `lib/calculator/copy.ts`
- Test: `tests/calculator/catalog.test.ts`
- Test: `tests/calculator/calculate.test.ts`
- Test: `tests/calculator/dependencies.test.ts`
- Test: `tests/calculator/validation.test.ts`
- Test: `tests/calculator/work-steps.test.tsx`
- Test: `tests/calculator/estimate-api.test.ts`
- Test: `tests/calculator/outputs.test.ts`

**Interfaces:**
- Produces: catalogue version `2026-08-16.v4` and active item `CE-004`.
- Produces: `validateRoomCeilingAllocation(room, selections)` returning `{ valid: true }` or `{ valid: false; code; roomId }`.

- [ ] **Step 1: Write failing catalogue, calculation, and output tests**

```ts
expect(getCatalogItem("CE-004")).toMatchObject({ unit: "m2", price: 60, currency: "GEL" });
expect(calculateSelections([{ scopeId: "room", itemId: "CE-004", quantity: "8", ... }]).totalTetri).toBe(48_000);
```

Assert Georgian and English detailed output contains the label, variant, `8 m² × 60`, and `480` GEL.

- [ ] **Step 2: Write failing allocation tests**

Cover allowed split `CE-001=12` plus `CE-004=8` for a 20 m² ceiling and rejected total `CE-001=20` plus `CE-004=20`. Replace the old dependency test that expected `CE-003` to delete `CE-001` with a test that preserves both lines for distinct areas.

- [ ] **Step 3: Run focused tests and verify RED**

Run: `npx vitest run tests/calculator/catalog.test.ts tests/calculator/calculate.test.ts tests/calculator/dependencies.test.ts tests/calculator/validation.test.ts tests/calculator/work-steps.test.tsx tests/calculator/estimate-api.test.ts tests/calculator/outputs.test.ts`

Expected: `CE-004` is unknown, old ceiling exclusivity removes split selections, and no allocation guard exists.

- [ ] **Step 4: Add `CE-004` and remove destructive ceiling resolution**

Add the active catalogue entry at 60 GEL/m² with the confirmed bilingual label and scope metadata. Remove `resolveCeiling()` from dependency resolution so all four ceiling finish IDs can coexist.

- [ ] **Step 5: Implement shared ceiling validation**

Define:

```ts
export const CEILING_FINISH_IDS = ["CE-001", "CE-002", "CE-003", "CE-004"] as const;

export function validateRoomCeilingAllocation(room: EstimateRoom, selections: readonly WorkSelection[]) {
  const available = room.ceilingArea || room.floorArea;
  return validateSurfaceAllocation({
    available,
    allocations: selections
      .filter((line) => line.scopeId === room.id && CEILING_FINISH_IDS.includes(line.itemId as CeilingFinishId))
      .map((line) => line.quantity),
  });
}
```

At calculator step index 3, block `Next` when invalid/overallocated and render a room-specific bilingual error. In `parseEstimateCreatePayload`, reject the same invalid allocation with `ceiling_area_required` or `ceiling_area_exceeded`.

- [ ] **Step 6: Run focused tests and verify GREEN**

Run: `npx vitest run tests/calculator/catalog.test.ts tests/calculator/calculate.test.ts tests/calculator/dependencies.test.ts tests/calculator/validation.test.ts tests/calculator/work-steps.test.tsx tests/calculator/estimate-api.test.ts tests/calculator/outputs.test.ts`

Expected: all focused tests pass.

- [ ] **Step 7: Commit the ceiling change**

```bash
git add lib/calculator/catalog.ts tests/calculator/fixtures/confirmed-prices.ts lib/calculator/dependencies.ts lib/calculator/validation.ts lib/server/estimate-api.ts components/calculator/CalculatorApp.tsx components/calculator/steps/CeilingsStep.tsx components/calculator/steps/RoomWorkStep.tsx lib/calculator/copy.ts tests/calculator/catalog.test.ts tests/calculator/calculate.test.ts tests/calculator/dependencies.test.ts tests/calculator/validation.test.ts tests/calculator/work-steps.test.tsx tests/calculator/estimate-api.test.ts tests/calculator/outputs.test.ts
git commit -m "feat: add stretch ceiling allocation rules"
```

### Task 4: Restrict `PLB-012` to kitchens

**Files:**
- Create: `lib/calculator/relevance.ts`
- Modify: `components/calculator/steps/RoomWorkStep.tsx`
- Modify: `lib/calculator/state.ts`
- Modify: `lib/server/estimate-api.ts`
- Test: `tests/calculator/relevance.test.ts`
- Test: `tests/calculator/work-steps.test.tsx`
- Test: `tests/calculator/state.test.ts`
- Test: `tests/calculator/estimate-api.test.ts`

**Interfaces:**
- Produces: `isCatalogItemRelevantToRoom(itemId: string, room: EstimateRoom): boolean`.

- [ ] **Step 1: Write failing relevance tests**

```ts
expect(isCatalogItemRelevantToRoom("PLB-012", kitchen)).toBe(true);
expect(isCatalogItemRelevantToRoom("PLB-012", living)).toBe(false);
expect(isCatalogItemRelevantToRoom("PLB-003", living)).toBe(true);
```

Component coverage must assert the kitchen package appears only inside the kitchen section. Reducer coverage must assert changing a selected kitchen to `living` removes `PLB-012` and its untouched dependency-generated `PLB-008`. API coverage must reject a non-kitchen scope with `plb_012_requires_kitchen`.

- [ ] **Step 2: Run focused tests and verify RED**

Run: `npx vitest run tests/calculator/relevance.test.ts tests/calculator/work-steps.test.tsx tests/calculator/state.test.ts tests/calculator/estimate-api.test.ts`

Expected: `PLB-012` is currently shown and accepted in all rooms.

- [ ] **Step 3: Implement and enforce the one confirmed restriction**

```ts
export function isCatalogItemRelevantToRoom(itemId: string, room: EstimateRoom): boolean {
  return itemId !== "PLB-012" || room.type === "kitchen";
}
```

Use the helper in the room work list, reducer selection guard/type-change cleanup, and estimate API. Do not add any other room restriction.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `npx vitest run tests/calculator/relevance.test.ts tests/calculator/work-steps.test.tsx tests/calculator/state.test.ts tests/calculator/estimate-api.test.ts`

Expected: all focused tests pass.

- [ ] **Step 5: Commit kitchen relevance**

```bash
git add lib/calculator/relevance.ts components/calculator/steps/RoomWorkStep.tsx lib/calculator/state.ts lib/server/estimate-api.ts tests/calculator/relevance.test.ts tests/calculator/work-steps.test.tsx tests/calculator/state.test.ts tests/calculator/estimate-api.test.ts
git commit -m "fix: limit kitchen sink package to kitchens"
```

### Task 5: Consolidated specification and regression verification

**Files:**
- Modify: `docs/briefs/2026-08-12-renovation-calculator-working-spec.md`
- Test: all calculator and project tests.

**Interfaces:**
- Consumes: final item/rule IDs and copy from Tasks 1–4.
- Produces: one authoritative specification covering 58 active items and Feedback Update #3.

- [ ] **Step 1: Update the working specification**

Record `UX-ROOM-AREA-INLINE-001`, `PLINTH-AUTO-ESTIMATE-001`, `EXC-CEILING-AREA-CE004`, and `ROOM-PLB-012-KITCHEN-ONLY`; add `CE-004`; update catalogue count from 57 to 58; replace obsolete ceiling exclusivity text with the total-allocation rule; add the 2026-08-16 changelog entry.

- [ ] **Step 2: Run static and full automated verification**

Run:

```bash
git diff --check
npx tsc --noEmit
npm test
npm run build
npm run build:vercel
```

Expected: every command exits 0; Vitest reports zero failed tests; Vinext and Next production builds complete.

- [ ] **Step 3: Review the complete diff against the approved design**

Verify line-by-line that room naming and wet-room behavior are unchanged, only skirting gets the automatic linear-meter logic, all four ceiling items share allocation, and only `PLB-012` receives a new room restriction.

- [ ] **Step 4: Browser regression**

On local `/en/calculator` and `/calculator`, verify desktop and 390 px mobile flows: inline area, room-details CTA, automatic/manual skirting, split ceilings, over-allocation error, kitchen-only item, final estimate, WhatsApp link, and zero console errors.

- [ ] **Step 5: Commit specification and final regression adjustments**

```bash
git add docs/briefs/2026-08-12-renovation-calculator-working-spec.md
git commit -m "docs: merge calculator feedback update 3"
```

- [ ] **Step 6: Push and verify production**

```bash
git push origin main
```

Wait until `https://homelikeme.vercel.app/en/calculator` exposes `WC`, `CE-004`, inline room area, the skirting estimator, and kitchen-only `PLB-012`; repeat the decisive browser checks and confirm zero console errors.
