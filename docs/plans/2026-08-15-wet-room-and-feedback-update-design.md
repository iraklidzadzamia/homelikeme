# Renovation Calculator — Wet Room and Feedback Update Design

**Status:** Approved on 2026-08-15  
**Scope:** Testing Feedback Update #2 plus Wet Room & Wall Area UX Clarification

## Goal

Extend the calculator with an independent wet-room classification, wet-room-only towel radiators, the confirmed washbasin and sliding-partition prices, and a single wall-area helper without breaking existing estimates or output formats.

## Room model

- Persist `isWetRoom` on every room. Heating eligibility must read this field and must not compare a room type to the literal `bathroom` string.
- Add `wc` as a customer-facing room type.
- New `bathroom` and `wc` rooms default to `isWetRoom: true`; all other standard types default to `false`.
- The room editor exposes the wet-room classification for custom/other rooms so an appropriate custom space can be marked as wet.
- Changing a room type applies the new type's default classification. A custom `other` room keeps an explicitly editable classification.
- Existing saved drafts that lack the field are migrated by deriving the initial value from their room type.

## Heating

- Add `HT-007` (standard heated towel rail, 180 GEL/piece) and `HT-008` (decorative heated towel rail, 400 GEL/piece) with their confirmed included and excluded scope.
- Show both variants only when `room.isWetRoom === true`.
- Treat them as one mutually exclusive variant group. Selecting one replaces the other in the same room, while all other Heating Items remain combinable.
- Default quantity is `1`. The selected variant exposes an integer input accepting positive values only.
- Towel-rail calculations do not require room floor area. Server normalization and validation enforce wet-room eligibility, mutual exclusion, and a positive integer quantity.

## Other confirmed catalogue updates

- Add `PLB-015`, Built-in washbasin, 550 GEL/piece, immediately after `PLB-003`.
- Standard and built-in washbasin quantities remain independently editable so a room can contain different physical basins. Neither item automatically creates the other, preventing automatic double-counting.
- Add `DR-003`, Sliding glass partition, 400 GEL/linear meter. Use the existing decimal linear-meter quantity control and localized unit label.

## Wall-area UX

- Add the confirmed Georgian and English helper only to the main room `wallArea` input.
- Do not repeat the helper beside painting, wallpaper, panels, tiles, or other wall-work quantity fields.
- Keep the entered wall area fully editable; the helper is guidance and performs no automatic calculation.

## Outputs and compatibility

- Catalogue-driven estimate, public estimate, print/PDF, and WhatsApp outputs must include all new selected lines with localized labels, units, quantities, prices, and totals.
- Snapshots and drafts persist `isWetRoom`; older payloads remain readable through normalization.
- Catalogue version is bumped and the consolidated working specification is updated with the new confirmed rules and price IDs.

## Verification

- Unit tests cover room classification defaults/migration, towel eligibility, exclusivity, integer quantities, prices, and calculations.
- Component tests cover Georgian and English room/heating UI and the wall helper placement.
- Output tests cover the final estimate, PDF/print representation, public estimate, and WhatsApp text.
- Run the full test suite, TypeScript check, production build, and a desktop/mobile browser walkthrough.
