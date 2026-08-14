# Heating Module and Room UX Correction Design

**Date:** 2026-08-14
**Status:** Approved by the confirmed Heating/Room UX handoff and its final business clarification
**Business source of truth:** `docs/briefs/2026-08-12-renovation-calculator-working-spec.md`

## 1. Goal

Extend the existing room-based renovation calculator with six confirmed Heating items and correct the room-creation experience so customers can create, name, edit, and remove rooms without a scrolling trap. The update must preserve every existing price, dependency, snapshot, and output behavior.

## 2. Chosen Product Shape

The wizard becomes a nine-stage flow:

1. Project.
2. Rooms.
3. Floors and walls.
4. Ceilings.
5. Heating.
6. Plumbing.
7. Electrical.
8. Doors and decor.
9. Result.

Heating receives a dedicated stage after Ceilings. Keeping it separate from Plumbing makes the six room-level choices, section explanations, underfloor-area override, and boiler exclusion understandable without overcrowding another step.

## 3. Room Manager UX

The Rooms stage starts with a compact grid/list of the confirmed room types. Each type exposes an add action and a visible count; repeatable types can also be decremented. Adding a standard room creates a stable room ID immediately but does not open every room as a large form.

Below the manager, created rooms appear as compact cards showing the resolved display name, floor area when entered, and Edit/Remove actions. Only one room detail editor is expanded at a time. The editor contains room type, custom name when the type is Other, floor area, wall area, ceiling area, and perimeter. The type manager remains above the compact list and does not become buried beneath multiple expanded forms.

Removing an empty room is immediate. Removing a room that has geometry, selected work, review answers, or existing-point answers requires the confirmed localized warning. Confirmation is handled in the Rooms UI; the reducer remains a deterministic data operation.

## 4. Stable Room Identity and Display Names

`room.id` remains the only relational key. Work selections, unresolved entries, plumbing-point state, totals, and snapshots continue to attach to that ID.

The customer-facing name is resolved from room type, locale, and the complete room list:

- one bedroom: `საძინებელი` / `Bedroom`;
- multiple bedrooms: `საძინებელი 1`, `საძინებელი 2` / `Bedroom 1`, `Bedroom 2`;
- an Other room: the exact trimmed customer name;
- unknown legacy room types: the stored legacy name as a safe fallback.

Changing type or custom name never changes the room ID and therefore never removes existing work. Adding or deleting a duplicate standard type recalculates visible numbering without moving work between IDs.

The same resolver is used in Rooms, every work step, Heating, result subtotals, detailed lines, print/PDF, WhatsApp, public estimates, and stored snapshot rendering. This prevents UI and exported output from drifting back to generic `Room 1` labels.

## 5. Heating Catalogue Model

The catalogue adds category `heating`, unit `section`, and `HT-001–HT-006`. Sectional items carry structured coverage metadata rather than embedding formulas in UI copy:

- `HT-002`, `HT-003`: `1.5 m²/section`;
- `HT-004`, `HT-005`: `3 m²/section`.

The catalogue version advances because current estimates must snapshot the six new exact prices. Existing immutable estimates continue rendering stored lines and prices.

## 6. Heating Selection UX

Every room appears as a focused Heating card. Heating choices are checkboxes, not radio buttons: different Heating items may coexist in the same room, while the same room/item pair remains unique. Selecting nothing represents No heating; no zero-price catalogue item is created.

For each choice:

- `HT-001` shows one room at `300 GEL`.
- `HT-002–HT-005` show the room area, automatically required section count, per-section price, and line total. No section input is rendered.
- `HT-006` starts with the full room floor area and exposes a labelled Heated area input. Helper copy explains that it can only be reduced. Validation enforces `0 < heated_area <= room_area`.

The boiler exclusion note is visible within the Heating stage and remains available in the final output context. No collector, main-pipe, distribution, or boiler-purchase line is added.

## 7. Heating Calculation and Data Flow

Pure calculation helpers derive Heating quantities from room geometry:

```text
HT-001 quantity = 1 room
HT-002/HT-003 quantity = CEIL(room_area / 1.5)
HT-004/HT-005 quantity = CEIL(room_area / 3)
HT-006 quantity = validated heated_area
```

Room area means the configured room floor area. Section calculations always round upward. The reducer recalculates displayed sectional quantities whenever that room's floor area changes. The server-side snapshot path derives the same quantities again from submitted room geometry, so a manipulated client cannot lower the section count.

Underfloor area is explicit customer input after its initial default. Changing the room area does not silently overwrite a customer-reduced value; it does revalidate the upper bound. If a previously valid override becomes larger than the new room area, the Heating stage and finalization remain blocked until corrected.

Estimate lines preserve enough Heating calculation metadata to render `room area → required sections × price = total` from the immutable snapshot without consulting the future catalogue.

## 8. State, Drafts, and Snapshots

The live room shape stays backward-compatible with existing stable IDs and geometry fields. Standard display names are derived rather than stored as relational data; the existing name field is retained for custom and legacy fallback use. Draft validation accepts the current shape while new actions use explicit room types.

The snapshot stores the room facts and finalized Heating line metadata needed for reproducible outputs. Existing schema-version-one snapshots remain readable. The current catalogue version changes, but old snapshots are never recalculated against it.

The step bound changes from indices `0–7` to `0–8`. Draft validation, progress rendering, navigation, and result creation use the same shared step count so the extra stage cannot be skipped or rejected as incompatible.

## 9. Errors and Accessibility

- A Heating choice that depends on missing or zero room area exposes a linked room-area error and cannot produce a line.
- Underfloor-area errors name the affected room and input.
- Dynamic section results use a polite status region; they do not steal focus.
- Room manager buttons have explicit localized accessible names including room type and action.
- Expanded room cards expose their state and keep keyboard focus predictable.
- Destructive room confirmation uses the exact approved Georgian/English copy.

## 10. Testing Strategy

Implementation follows red-green-refactor cycles. Focused tests cover:

- all 53 active catalogue items and exact Heating metadata;
- every confirmed `CEIL()` example and boundary;
- multi-system Heating in one room with no duplicate room/item pair;
- `HT-006` default, valid reduction, zero rejection, and over-room rejection;
- server-side re-derivation of sectional quantities;
- room type counts, compact single-editor behavior, natural duplicate numbering, and custom names;
- rename persistence and guarded deletion;
- room display names in work steps, final result, print formatter, WhatsApp, public snapshot, and share payload;
- nine-step keyboard navigation, draft restore, mobile layout, and existing dependency regressions;
- both production builds and real-browser desktop/mobile flows.

## 11. Non-Goals

- No Heating boiler purchase price.
- No separate collector, main-pipe, or standard distribution Price Items.
- No manual section-count entry.
- No change to existing non-Heating prices or dependency semantics.
- No replacement of stable room IDs with display names.
