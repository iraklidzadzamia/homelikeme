# Heating Module and Room UX Correction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the confirmed room-aware Heating module and replace the expanded room-creation list with a compact, stable-ID room manager whose display names propagate through every estimate output.

**Architecture:** Keep catalogue data, room naming, Heating arithmetic, and output formatting in pure TypeScript modules. The UI dispatches stable room-ID actions and stores explicit work selections; the calculation/snapshot path independently re-derives sectional radiator quantities from room floor area. Existing snapshots remain immutable and readable while the current catalogue advances to the six new Heating items.

**Tech Stack:** Next.js 16, React 19, TypeScript 5.9, CSS Modules, Vitest, Testing Library, Vinext, Vercel Next build.

## Global Constraints

- Preserve every existing non-Heating Price Item ID, price, dependency, and scope.
- Add exactly `HT-001–HT-006`; current active count becomes `53`, deprecated IDs remain `EL-005` and `DM-001`.
- Different Heating Items may coexist in one room; the same room/item pair may not be duplicated.
- `HT-002/HT-003 = CEIL(room_area / 1.5)` sections; `HT-004/HT-005 = CEIL(room_area / 3)` sections.
- Never ask the customer to enter sectional-radiator quantity.
- `HT-006` defaults to room area and validates `0 < heated_area <= room_area`.
- Standard Heating main pipes, collector, distribution, fittings, connection, materials, installation, and labor are included; never create separate prices for them.
- The Heating boiler is customer-purchased and contributes `0` to the estimate.
- Room IDs stay stable across type/name edits; deleting a populated room requires confirmation.
- Use the resolved room display name in every work step, result, print/PDF, share snapshot, public estimate, and WhatsApp output.
- Georgian and English use identical IDs, rules, totals, and step order.
- Follow test-driven development: every production behavior begins with a focused failing test.

---

## File Structure

- `lib/calculator/rooms.ts`: confirmed room types, localized display-name resolution, populated-room detection.
- `lib/calculator/heating.ts`: Heating IDs, section derivation, underfloor validation, selection normalization, calculation metadata.
- `components/calculator/steps/RoomsStep.tsx`: compact room manager and one expanded editor.
- `components/calculator/steps/HeatingStep.tsx`: room-aware multi-select Heating controls.
- Existing catalogue, state, calculation, snapshot, output, API, copy, app-shell, and CSS files remain responsible for their current domains and receive only the extensions listed below.

---

### Task 1: Add stable room types and one display-name resolver

**Files:**

- Create: `lib/calculator/rooms.ts`
- Modify: `lib/calculator/types.ts`
- Modify: `lib/calculator/copy.ts`
- Modify: `lib/calculator/outputs.ts`
- Modify: `components/calculator/steps/RoomWorkStep.tsx`
- Test: `tests/calculator/rooms.test.ts`
- Test: `tests/calculator/outputs.test.ts`

**Interfaces:**

- Produces: `ROOM_TYPES`, `RoomType`, `isRoomType(value)`, `formatRoomDisplayName(rooms, roomId, locale)`, `roomHasData(state, roomId)`.
- Consumes: existing `EstimateRoom`, `CalculatorState`, and bilingual calculator copy.

- [ ] **Step 1: Write failing room-name tests**

Create `tests/calculator/rooms.test.ts` with these concrete cases:

```ts
import { describe, expect, it } from "vitest";
import { formatRoomDisplayName } from "../../lib/calculator/rooms";

const room = (id: string, type: string, name = "") => ({
  id,
  type,
  name,
  floorArea: "",
  wallArea: "",
  ceilingArea: "",
  perimeter: "",
});

describe("room display names", () => {
  it("uses an unnumbered localized type name for one room", () => {
    const rooms = [room("living-1", "living")];
    expect(formatRoomDisplayName(rooms, "living-1", "ka")).toBe("მისაღები");
    expect(formatRoomDisplayName(rooms, "living-1", "en")).toBe("Living room");
  });

  it("numbers duplicate standard room types in stable list order", () => {
    const rooms = [room("bed-1", "bedroom"), room("bed-2", "bedroom")];
    expect(formatRoomDisplayName(rooms, "bed-1", "en")).toBe("Bedroom 1");
    expect(formatRoomDisplayName(rooms, "bed-2", "en")).toBe("Bedroom 2");
  });

  it("uses the exact custom Other name and a legacy fallback", () => {
    const rooms = [room("office", "other", "Office"), room("legacy", "library", "Library")];
    expect(formatRoomDisplayName(rooms, "office", "en")).toBe("Office");
    expect(formatRoomDisplayName(rooms, "legacy", "en")).toBe("Library");
  });
});
```

- [ ] **Step 2: Run the test and verify RED**

Run:

```bash
npm run test:calculator -- tests/calculator/rooms.test.ts
```

Expected: FAIL because `lib/calculator/rooms.ts` does not exist.

- [ ] **Step 3: Implement the room type and resolver**

Add to `lib/calculator/types.ts`:

```ts
export type RoomType = "living" | "bedroom" | "kitchen" | "hall" | "bathroom" | "balcony" | "storage" | "other";
```

Create `lib/calculator/rooms.ts` with one authoritative type list and a resolver that:

```ts
export const ROOM_TYPES = ["living", "bedroom", "kitchen", "hall", "bathroom", "balcony", "storage", "other"] as const;

export function isRoomType(value: string): value is RoomType {
  return ROOM_TYPES.includes(value as RoomType);
}

export function formatRoomDisplayName(
  rooms: readonly EstimateRoom[],
  roomId: string,
  locale: CalculatorLocale,
): string {
  const selected = rooms.find((room) => room.id === roomId);
  if (!selected) return roomId;
  if (!isRoomType(selected.type)) return selected.name.trim() || roomId;
  if (selected.type === "other") return selected.name.trim() || CALCULATOR_COPY[locale].rooms.other;
  const siblings = rooms.filter((room) => room.type === selected.type);
  const label = CALCULATOR_COPY[locale].rooms[selected.type];
  return siblings.length === 1 ? label : `${label} ${siblings.findIndex((room) => room.id === roomId) + 1}`;
}
```

Add `hall`, `balcony`, and `storage` labels to both locales. Keep the existing five labels unchanged.

- [ ] **Step 4: Route every existing visible room name through the resolver**

Change `formatScopeName()` in `lib/calculator/outputs.ts` and each `room.name` heading in `RoomWorkStep.tsx` to call `formatRoomDisplayName(snapshot.rooms, scopeId, locale)` or `formatRoomDisplayName(state.rooms, room.id, locale)`. Add an output assertion that a stored `name: "Room 1"`, `type: "bedroom"` renders `Bedroom`, not `Room 1`.

- [ ] **Step 5: Verify GREEN and commit**

Run:

```bash
npm run test:calculator -- tests/calculator/rooms.test.ts tests/calculator/outputs.test.ts tests/calculator/work-steps.test.tsx
```

Expected: all focused suites PASS.

Commit:

```bash
git add lib/calculator/rooms.ts lib/calculator/types.ts lib/calculator/copy.ts lib/calculator/outputs.ts components/calculator/steps/RoomWorkStep.tsx tests/calculator/rooms.test.ts tests/calculator/outputs.test.ts
git commit -m "feat: add stable room display names"
```

---

### Task 2: Replace expanded room creation with a compact manager

**Files:**

- Modify: `lib/calculator/state.ts`
- Modify: `components/calculator/CalculatorApp.tsx`
- Modify: `components/calculator/steps/RoomsStep.tsx`
- Modify: `components/calculator/calculator.module.css`
- Modify: `lib/calculator/copy.ts`
- Test: `tests/calculator/state.test.ts`
- Test: `tests/calculator/project-rooms.test.tsx`
- Test: `tests/calculator/accessibility.test.tsx`

**Interfaces:**

- Consumes: Task 1 `ROOM_TYPES`, `RoomType`, `formatRoomDisplayName`, `roomHasData`.
- Produces: reducer action `room/add` with explicit `roomType`, compact add/remove controls, single expanded editor.

- [ ] **Step 1: Write failing reducer and interaction tests**

Add reducer coverage proving that type/name changes retain selections on the same room ID:

```ts
const withRoom = calculatorReducer(initial, { type: "room/add", roomId: "r1", roomType: "bedroom" });
const withWork = calculatorReducer(withRoom, {
  type: "selection/toggle",
  scopeId: "r1",
  itemId: "FL-001",
  quantity: "12",
  selected: true,
});
const renamed = calculatorReducer(withWork, { type: "room/set", roomId: "r1", field: "type", value: "other" });
expect(renamed.rooms[0].id).toBe("r1");
expect(renamed.selections).toContainEqual(expect.objectContaining({ scopeId: "r1", itemId: "FL-001" }));
```

Update `project-rooms.test.tsx` to prove:

- all eight room-type add controls are available before any editor;
- two Bedroom clicks create compact `Bedroom 1` and `Bedroom 2` cards;
- only one room editor is visible at a time;
- adding Other opens its editor and exact custom name propagates;
- changing Bedroom 2 to Other does not lose its entered geometry;
- populated removal calls `window.confirm`, cancel preserves data, approve removes it.

- [ ] **Step 2: Run focused tests and verify RED**

Run:

```bash
npm run test:calculator -- tests/calculator/state.test.ts tests/calculator/project-rooms.test.tsx tests/calculator/accessibility.test.tsx
```

Expected: FAIL on the missing `roomType` action and compact controls.

- [ ] **Step 3: Implement explicit room creation and populated-room detection**

Change the action to:

```ts
| { type: "room/add"; roomId: string; roomType: RoomType }
```

The reducer creates:

```ts
{
  id: action.roomId,
  name: "",
  type: action.roomType,
  floorArea: "",
  wallArea: "",
  ceilingArea: "",
  perimeter: "",
}
```

Implement `roomHasData(state, roomId)` as true when the room has any non-empty geometry/custom name, any selection, any `needsReview`, or any existing plumbing-point answer.

- [ ] **Step 4: Implement the compact UI and responsive CSS**

Pass `locale` into `RoomsStep`. Inside it keep `expandedRoomId` local UI state. Render:

- a `roomManager` grid of eight type rows/cards;
- localized `Add {type}` buttons and current counts;
- compact cards with display name, optional floor area, Edit, and Remove;
- one conditional `roomEditor` for `expandedRoomId`;
- the name field only for `type === "other"`;
- `window.confirm(copy.rooms.deleteWarning)` only when `roomHasData` is true.

Add the exact approved deletion copy:

```ts
// ka
deleteWarning: "ამ სივრცის წაშლით მასთან დაკავშირებული ყველა შეყვანილი სამუშაო და მონაცემიც წაიშლება. გავაგრძელოთ?"
// en
deleteWarning: "Deleting this room will also remove all work items and data assigned to it. Continue?"
```

At `max-width: 800px`, use two compact manager columns where space permits and one editor column. Do not use a fixed overlay that covers the existing mobile total bar.

- [ ] **Step 5: Verify GREEN and commit**

Run the three focused suites, then:

```bash
git add lib/calculator/state.ts lib/calculator/copy.ts components/calculator/CalculatorApp.tsx components/calculator/steps/RoomsStep.tsx components/calculator/calculator.module.css tests/calculator/state.test.ts tests/calculator/project-rooms.test.tsx tests/calculator/accessibility.test.tsx
git commit -m "feat: add compact room manager"
```

---

### Task 3: Add the six confirmed Heating catalogue items

**Files:**

- Modify: `lib/calculator/types.ts`
- Modify: `lib/calculator/catalog.ts`
- Modify: `lib/calculator/copy.ts`
- Modify: `tests/calculator/fixtures/confirmed-prices.ts`
- Modify: `tests/calculator/catalog.test.ts`
- Modify: `tests/calculator/copy.test.ts`

**Interfaces:**

- Produces: category `heating`, unit `section`, optional `coverageM2PerSection`, exact `HT-001–HT-006` catalogue records.

- [ ] **Step 1: Extend the independent fixture and write failing catalogue assertions**

Append these exact fixture entries:

```ts
"HT-001": ["room", 300, "GEL"],
"HT-002": ["section", 85, "GEL"],
"HT-003": ["section", 100, "GEL"],
"HT-004": ["section", 190, "GEL"],
"HT-005": ["section", 235, "GEL"],
"HT-006": ["m2", 150, "GEL"],
```

Change the expected count to `53`, catalogue version to `2026-08-14.v2`, and assert:

```ts
expect(getCatalogItem("HT-002")).toMatchObject({ coverageM2PerSection: "1.5" });
expect(getCatalogItem("HT-005")).toMatchObject({ coverageM2PerSection: "3" });
expect(getSelectableCatalog("heating")).toHaveLength(6);
```

- [ ] **Step 2: Run catalogue/copy tests and verify RED**

Run:

```bash
npm run test:calculator -- tests/calculator/catalog.test.ts tests/calculator/copy.test.ts
```

Expected: FAIL on missing category, unit, items, and copy.

- [ ] **Step 3: Extend catalogue types and metadata**

Add `"section"` to `CatalogUnit`, `"heating"` to `CatalogCategory`, and `coverageM2PerSection?: string` to active items. Allow the `active()` helper options to carry this metadata.

Add all six items with the exact Georgian/English labels, confirmed prices, units, and coverage values. Advance `CATALOG_VERSION` to `2026-08-14.v2`.

- [ ] **Step 4: Add complete bilingual Heating copy**

Add:

- progress step `გათბობა` / `Heating`;
- category label;
- unit `სექცია` / `section`;
- required-section sentence;
- `გასათბობი ფართობი` / `Heated area`;
- the approved helper text;
- missing-room-area and invalid-heated-area errors;
- the exact boiler exclusion note.

Keep copy-key parity testable by the existing recursive copy test.

- [ ] **Step 5: Verify GREEN and commit**

Run focused suites and commit:

```bash
git add lib/calculator/types.ts lib/calculator/catalog.ts lib/calculator/copy.ts tests/calculator/fixtures/confirmed-prices.ts tests/calculator/catalog.test.ts tests/calculator/copy.test.ts
git commit -m "feat: add confirmed heating catalogue"
```

---

### Task 4: Implement authoritative Heating arithmetic

**Files:**

- Create: `lib/calculator/heating.ts`
- Modify: `lib/calculator/calculate.ts`
- Modify: `lib/calculator/snapshot.ts`
- Modify: `lib/calculator/state.ts`
- Test: `tests/calculator/heating.test.ts`
- Modify: `tests/calculator/calculate.test.ts`
- Modify: `tests/calculator/snapshot.test.ts`

**Interfaces:**

- Produces: `HEATING_ITEM_IDS`, `HeatingItemId`, `isHeatingItemId`, `deriveHeatingSelection`, `normalizeHeatingSelections`, `syncRoomDerivedHeating`.
- Extends: `CalculateEstimateInput.roomAreasByScope` and `EstimateLine.heating` metadata.

- [ ] **Step 1: Write failing pure arithmetic tests**

Create `tests/calculator/heating.test.ts` covering the confirmed boundaries:

```ts
expect(deriveHeatingSelection("HT-002", "9")).toMatchObject({ quantity: "6", requiredSections: 6 });
expect(deriveHeatingSelection("HT-002", "10")).toMatchObject({ quantity: "7", requiredSections: 7 });
expect(deriveHeatingSelection("HT-004", "12")).toMatchObject({ quantity: "4", requiredSections: 4 });
expect(deriveHeatingSelection("HT-004", "13")).toMatchObject({ quantity: "5", requiredSections: 5 });
expect(deriveHeatingSelection("HT-001", "20").quantity).toBe("1");
expect(deriveHeatingSelection("HT-006", "10", "6").quantity).toBe("6");
expect(() => deriveHeatingSelection("HT-006", "10", "0")).toThrow("invalid_heated_area");
expect(() => deriveHeatingSelection("HT-006", "10", "11")).toThrow("heated_area_exceeds_room");
```

Add a normalization test proving a submitted `HT-002 quantity: "1"` for a `10 m²` room becomes `7`, and two different Heating IDs remain while a duplicate room/item pair is rejected by the existing duplicate guard.

- [ ] **Step 2: Run tests and verify RED**

Run:

```bash
npm run test:calculator -- tests/calculator/heating.test.ts tests/calculator/calculate.test.ts tests/calculator/snapshot.test.ts
```

Expected: FAIL because the Heating arithmetic module and metadata do not exist.

- [ ] **Step 3: Implement scaled, upward-rounded derivation**

Use `parseQuantity()` for room/coverage values and integer division for sections:

```ts
const requiredSections = Math.ceil(parseQuantity(roomArea) / parseQuantity(item.coverageM2PerSection));
```

Return immutable metadata:

```ts
export const HEATING_ITEM_IDS = ["HT-001", "HT-002", "HT-003", "HT-004", "HT-005", "HT-006"] as const;
export type HeatingItemId = (typeof HEATING_ITEM_IDS)[number];

export type HeatingCalculationMeta =
  | { kind: "room"; roomArea: string }
  | { kind: "sections"; roomArea: string; coverageM2PerSection: string; requiredSections: number }
  | { kind: "heated-area"; roomArea: string; heatedArea: string };
```

`normalizeHeatingSelections()` must require a known positive room area for every Heating selection, replace `HT-001–HT-005` quantities authoritatively, validate `HT-006`, and leave non-Heating selections byte-for-byte equivalent.

- [ ] **Step 4: Integrate the normalizer into calculation and snapshots**

Add `roomAreasByScope?: Readonly<Record<string, string>>` to calculation input. Normalize before selection validation and dependency resolution. Store Heating metadata on each `EstimateLine` so old snapshots can render their frozen calculation explanation.

In `createEstimateSnapshot()`, pass:

```ts
roomAreasByScope: Object.fromEntries(input.rooms.map((room) => [room.id, room.floorArea]))
```

In the reducer, `syncRoomDerivedHeating()` updates selected `HT-001–HT-005` quantities when `floorArea` changes but leaves an explicit `HT-006` override untouched.

- [ ] **Step 5: Verify GREEN and commit**

Run the three focused suites and commit:

```bash
git add lib/calculator/heating.ts lib/calculator/calculate.ts lib/calculator/snapshot.ts lib/calculator/state.ts tests/calculator/heating.test.ts tests/calculator/calculate.test.ts tests/calculator/snapshot.test.ts
git commit -m "feat: calculate room heating quantities"
```

---

### Task 5: Add the dedicated multi-select Heating step

**Files:**

- Create: `components/calculator/steps/HeatingStep.tsx`
- Modify: `components/calculator/CalculatorApp.tsx`
- Modify: `components/calculator/Progress.tsx`
- Modify: `components/calculator/calculator.module.css`
- Modify: `lib/calculator/state.ts`
- Modify: `lib/calculator/draft.ts`
- Test: `tests/calculator/heating-step.test.tsx`
- Modify: `tests/calculator/shell.test.tsx`
- Modify: `tests/calculator/draft.test.ts`
- Modify: `tests/calculator/accessibility.test.tsx`

**Interfaces:**

- Consumes: Task 3 catalogue/copy and Task 4 derivation.
- Produces: wizard step index `4`, multi-select controls, read-only section results, editable bounded `HT-006` area.

- [ ] **Step 1: Write failing Heating-step tests**

Create a helper that reaches Heating with one `10 m²` Bedroom, then assert:

- six checkboxes are present;
- choosing `HT-006` sets Heated area to `10`;
- changing it to `6` changes the total to `GEL 900`;
- `0` and `11` expose linked validation errors;
- choosing `HT-002` simultaneously keeps `HT-006` and shows `7 sections required` plus `GEL 595`;
- no editable quantity input exists for `HT-002`;
- unchecking `HT-002` leaves `HT-006` intact;
- no Heating selection is represented twice.

Update shell/draft tests to expect nine step labels and valid indices `0–8`.

- [ ] **Step 2: Run focused tests and verify RED**

Run:

```bash
npm run test:calculator -- tests/calculator/heating-step.test.tsx tests/calculator/shell.test.tsx tests/calculator/draft.test.ts tests/calculator/accessibility.test.tsx
```

Expected: FAIL on missing step and old step bounds.

- [ ] **Step 3: Implement state actions for Heating selection**

Add:

```ts
| { type: "heating/toggle"; roomId: string; itemId: HeatingItemId; selected: boolean }
| { type: "heating/set-area"; roomId: string; quantity: string }
```

On toggle-on, derive the default from current `floorArea` and add one selection. On toggle-off, remove only that room/item pair. `heating/set-area` updates only `HT-006` for that room. Keep validation errors in the UI; invalid text may remain in state but cannot finalize an estimate.

- [ ] **Step 4: Implement the component and nine-stage navigation**

Render one Heating section per room with its resolved display name. Use checkboxes so combinations are valid. Render:

- price/unit beneath each option;
- polite section-result status for `HT-002–HT-005`;
- Heated area input/helper only when `HT-006` is checked;
- boiler exclusion note once at the top of the step.

Insert Heating after Ceilings in `CalculatorApp`, shift Plumbing/Electrical/Doors/Result, change result identity check from `7` to `8`, and clamp reducer/draft indices at `8`.

Extend `advance()` so leaving Heating validates every selected room line: a required room floor area must be positive, and every `HT-006` quantity must satisfy the confirmed lower/upper bounds. Focus the first linked error instead of advancing.

- [ ] **Step 5: Verify GREEN and commit**

Run focused suites and commit:

```bash
git add components/calculator/steps/HeatingStep.tsx components/calculator/CalculatorApp.tsx components/calculator/Progress.tsx components/calculator/calculator.module.css lib/calculator/state.ts lib/calculator/draft.ts tests/calculator/heating-step.test.tsx tests/calculator/shell.test.tsx tests/calculator/draft.test.ts tests/calculator/accessibility.test.tsx
git commit -m "feat: add room heating step"
```

---

### Task 6: Enforce room/Heating facts in the share API

**Files:**

- Modify: `lib/server/estimate-api.ts`
- Modify: `tests/calculator/estimate-api.test.ts`
- Modify: `tests/calculator/estimate-repository.test.ts`
- Modify: `tests/calculator/public-estimate.test.tsx`

**Interfaces:**

- Consumes: Task 4 server-side normalization through `createEstimateSnapshot()`.
- Produces: strict room-type parsing, rejection of orphan Heating scopes, immutable Heating metadata.

- [ ] **Step 1: Write failing API tamper tests**

POST a `10 m²` room with client `HT-002 quantity: "1"`; assert the repository receives quantity `7`, total `59_500` tetri, and section metadata. Add rejection tests for:

- Heating selection whose `scopeId` is not a submitted room;
- missing/zero room floor area;
- `HT-006` area above room floor area.

- [ ] **Step 2: Run API/repository/public tests and verify RED**

Run:

```bash
npm run test:calculator -- tests/calculator/estimate-api.test.ts tests/calculator/estimate-repository.test.ts tests/calculator/public-estimate.test.tsx
```

Expected: the tampered section quantity is currently accepted or Heating IDs are unknown.

- [ ] **Step 3: Harden payload parsing**

Validate confirmed room types for new payloads while retaining non-empty legacy type/name rendering only in stored snapshots. Before snapshot creation, reject any Heating scope absent from `payload.rooms`. Let `createEstimateSnapshot()` perform the authoritative quantity derivation and bounded underfloor validation.

- [ ] **Step 4: Preserve frozen Heating metadata through storage and public rendering**

Update snapshot shape validation only as needed for optional `line.heating` metadata. Do not recalculate a GET response. Public estimate tests must render the stored section count even if current catalogue metadata is changed in the test fixture.

- [ ] **Step 5: Verify GREEN and commit**

Run focused suites and commit:

```bash
git add lib/server/estimate-api.ts tests/calculator/estimate-api.test.ts tests/calculator/estimate-repository.test.ts tests/calculator/public-estimate.test.tsx
git commit -m "fix: validate shared heating estimates"
```

---

### Task 7: Propagate Heating math and room names through all outputs

**Files:**

- Modify: `lib/calculator/outputs.ts`
- Modify: `components/calculator/EstimateLines.tsx`
- Modify: `components/calculator/EstimateResult.tsx`
- Modify: `components/calculator/PublicEstimate.tsx`
- Modify: `tests/calculator/outputs.test.ts`
- Modify: `tests/calculator/result.test.tsx`
- Modify: `tests/calculator/public-estimate.test.tsx`

**Interfaces:**

- Consumes: Task 1 room resolver and Task 4 frozen line metadata.
- Produces: exact section explanation and room/category grouping in visual, print, WhatsApp, and public outputs.

- [ ] **Step 1: Write failing shared-output assertions**

Build one snapshot containing:

- `Living room`, `25 m²`, `HT-002 = 17 sections`;
- `Bedroom`, `15 m²`, `HT-001 = 1 room`;
- `Bathroom`, `6 m²`, `HT-006 = 6 m²`.

Assert result DOM, printable document, and WhatsApp all contain the resolved names and these facts:

```text
25 m² room → 17 sections required × GEL 85 = GEL 1,445
1 room × GEL 300 = GEL 300
6 m² × GEL 150 = GEL 900
```

Also assert Heating category subtotal and room subtotals match the combined lines.

- [ ] **Step 2: Run result/output tests and verify RED**

Run:

```bash
npm run test:calculator -- tests/calculator/outputs.test.ts tests/calculator/result.test.tsx tests/calculator/public-estimate.test.tsx
```

Expected: FAIL because generic line math lacks section metadata and current names may show stored generic values.

- [ ] **Step 3: Format Heating line math from the immutable line**

Update `formatLineMath()`:

- `kind: "sections"` renders room area, required sections, unit price, and total;
- `kind: "room"` uses the ordinary room unit math;
- `kind: "heated-area"` uses the explicit heated area;
- non-Heating lines retain their exact current formatting.

Use localized unit/copy strings; do not reconstruct coverage from the current catalogue.

- [ ] **Step 4: Keep one output path for visual/print/WhatsApp**

Ensure `EstimateLines`, result breakdowns, public estimate, print styles, `formatEstimateDocument`, and `formatWhatsAppMessage` all call the same room resolver and line formatter. Include the boiler exclusion note once in the final result and textual outputs when any Heating line exists.

- [ ] **Step 5: Verify GREEN and commit**

Run focused suites and commit:

```bash
git add lib/calculator/outputs.ts components/calculator/EstimateLines.tsx components/calculator/EstimateResult.tsx components/calculator/PublicEstimate.tsx tests/calculator/outputs.test.ts tests/calculator/result.test.tsx tests/calculator/public-estimate.test.tsx
git commit -m "feat: include heating in estimate outputs"
```

---

### Task 8: Update regressions, mobile UX, and end-to-end evidence

**Files:**

- Modify: `tests/calculator/project-rooms.test.tsx`
- Modify: `tests/calculator/work-steps.test.tsx`
- Modify: `tests/calculator/snapshot.test.ts`
- Modify: `tests/calculator/smoke.test.ts`
- Modify: `tests/e2e/calculator.md`
- Modify only defect-related source files discovered by verification.

**Interfaces:**

- Verifies: complete feature plus all pre-existing calculator behavior.

- [ ] **Step 1: Run the complete automated suite before browser work**

Run:

```bash
npm test
npx tsc --noEmit
```

Expected: all calculator and marketing regression tests PASS with no warnings caused by this change.

- [ ] **Step 2: Run both production builds**

Run:

```bash
npm run build
npm run build:vercel
```

Expected: Vinext and Next production builds PASS and list Georgian/English calculator routes.

- [ ] **Step 3: Verify desktop Georgian and English flows in a real browser**

Record exact outcomes in `tests/e2e/calculator.md` for:

1. create Living room, two Bedrooms, Bathroom, and custom Office from the compact manager;
2. edit only one room card at a time;
3. rename/change type without losing selected flooring;
4. cancel and approve populated-room deletion;
5. select `HT-006 + HT-002` in a `10 m²` room;
6. reduce heated area to `6 m²` and observe `7` automatic sections;
7. complete the result and inspect room/category totals, boiler note, print preview, and WhatsApp text;
8. repeat key labels on the other locale route.

- [ ] **Step 4: Verify mobile at approximately 390 × 844**

Confirm compact manager controls remain reachable, one editor does not hide Add controls, no horizontal overflow exists, the mobile total/action bar does not cover room or Heating fields, and keyboard/focus behavior remains usable.

- [ ] **Step 5: Run final clean verification and commit evidence**

Run fresh:

```bash
npm test
npx tsc --noEmit
npm run build
npm run build:vercel
git diff --check
git status --short
```

Remove only generated untracked build artifacts; do not discard user files. Commit verification notes and any evidence-backed fixes:

```bash
git add tests/e2e/calculator.md
git commit -m "test: verify heating and room UX"
```

Do not push or deploy until the user explicitly requests publication.
