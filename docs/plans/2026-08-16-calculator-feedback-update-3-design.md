# Renovation Calculator Feedback Update #3 — Design

**Date:** 2026-08-16  
**Status:** Approved

## Scope

Merge Testing Feedback Update #3 into the existing calculator without replacing the compact room manager or changing unrelated Price Item availability.

## Room card UX

- Keep the existing compact room list and one-expanded-card-at-a-time behavior.
- Show the room floor-area input directly in every collapsed room card immediately after the room is added.
- Use `Area / ფართობი` for the inline label and show the `m²` unit beside the field.
- Replace the generic `Edit / რედაქტირება` CTA with `Room details / ოთახის დეტალები` because the expanded panel contains type, custom name, wet-room classification, wall area, ceiling area, and perimeter—not the renovation work selector itself.
- Remove the duplicate floor-area field from the expanded details panel.
- Preserve stable room IDs, automatic duplicate numbering, custom-room naming, wet-room classification, deletion confirmation, and draft persistence.

## Skirting quantity assistance

- Apply the new automatic estimate only to `PL-001` and `PL-002`.
- Quantity priority:
  1. Use the room's explicitly entered perimeter when it is valid and positive.
  2. Otherwise calculate `4 × sqrt(room_floor_area)`.
  3. Round the displayed quantity to one decimal place.
- Store whether the selected skirting quantity is still automatic or has been manually overridden.
- While automatic, changing room area or perimeter updates the quantity.
- Editing the work quantity switches it to manual and future room geometry changes do not overwrite it.
- Show the confirmed bilingual helper beside selected skirting quantities.
- Do not change the behavior of other linear-meter items.

## Ceiling item and allocation

- Add `CE-004 — Stretch ceiling / ფრანგული გასაჭიმი ჭერი`, `60 GEL/m²`, including standard stretch-ceiling material, profiles/installation materials, installation, and labor.
- Increase the active catalogue version and item count.
- `CE-001`, `CE-002`, `CE-003`, and `CE-004` may coexist in one room when assigned to different ceiling areas.
- Remove the current behavior that deletes `CE-001/CE-002` whenever `CE-003` is selected.
- Validate `sum(selected ceiling finish areas) <= available ceiling area`.
- Available ceiling area is the explicit room ceiling area, with the existing floor-area fallback when no separate ceiling area is entered.
- Block progression from the ceiling step with a bilingual room-specific error when the allocation is invalid or exceeds the available area.
- Enforce the same rule in the estimate API so a forged payload cannot bypass it.
- Preserve the separate rule that the LED electrical scope included in `CE-003` must not be double charged as the same `EL-003` work.

## Kitchen-only plumbing item

- Show `PLB-012` only for rooms whose internal type is `kitchen`.
- Do not add restrictions for any other Price Item in this update.
- If a kitchen containing `PLB-012` is changed to another room type, remove `PLB-012` and release/remove its dependency-created `PLB-008` according to the existing dependency rules.
- Reject new estimate API payloads that assign `PLB-012` to a non-kitchen room.
- Keep historical immutable snapshots renderable.

## Data and compatibility

- Add optional quantity-source metadata to work selections so old drafts and snapshots remain compatible.
- Missing quantity-source metadata is treated as a normal manual quantity.
- The immutable estimate math remains based on the frozen quantity; output formatting does not depend on the source metadata.

## Verification

- Unit tests for skirting estimation, rounding, exact-perimeter priority, automatic synchronization, and manual override.
- Component tests for inline room area, revised room-details CTA, bilingual helper copy, `CE-004`, ceiling allocation blocking, and kitchen-only `PLB-012`.
- API tests for ceiling over-allocation and non-kitchen `PLB-012` rejection.
- Catalogue, calculation, snapshot, print/PDF, WhatsApp, and public-estimate regression coverage.
- TypeScript, full test suite, Vinext build, Next/Vercel build, and desktop/mobile browser checks in Georgian and English.
- Push verified commits to `origin/main`, wait for Vercel, then verify the updated production calculator.
