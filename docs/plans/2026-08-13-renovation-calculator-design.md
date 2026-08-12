# Renovation Calculator — Approved Product Design

**Date:** 2026-08-13  
**Status:** Approved  
**Business source of truth:** `docs/briefs/2026-08-12-renovation-calculator-working-spec.md`

## 1. Goal

Add a bilingual renovation cost calculator that is visible from the home-page hero, guides a customer through a room-based estimate, and produces a clear preliminary turnkey total without requiring contact details.

The calculator must use the confirmed catalogue of 47 active items, preserve price and exchange-rate history, explain automatic dependencies, and never invent a price for unresolved work.

## 2. Chosen Product Shape

The approved approach is a prominent compact calculator entry in the existing hero plus dedicated Georgian and English calculator routes:

- `/calculator`
- `/en/calculator`

The hero remains a split composition with copy on the left and the existing construction video on the right. The calculator entry appears below the hero description and contains only three inputs:

1. approximate area;
2. city;
3. initial property state.

The primary CTA opens the dedicated calculator and carries those values into the first step. The complete wizard is never squeezed into the hero.

## 3. Visual Direction

The calculator extends the current Home Like Me visual language rather than introducing a generic application style:

- warm paper background;
- dark ink borders and controls;
- acid-green accent for active states and primary actions;
- Georgia/Times display typography and Manrope/DM Mono utility typography already used by the site;
- square, editorial cards and visible rule lines;
- restrained motion with a reduced-motion fallback.

On desktop, the calculator page uses a main working column and a sticky estimate summary. On mobile, it becomes a full-screen single-column flow with a sticky bottom action containing the current total and the next-step button.

## 4. User Flow

The wizard has eight understandable stages:

1. Project — area, city, property state, architecture/design options.
2. Rooms — room names, types, and dimensions.
3. Floors and walls.
4. Ceilings.
5. Plumbing and wet zones.
6. Electrical work.
7. Doors and decor.
8. Preliminary estimate.

The progress indicator, current total, back action, and save state remain visible throughout. A customer can move backward without losing choices. Refreshing or closing the page does not destroy the device-local draft.

Rooms are compact cards. Detailed fields appear progressively after a customer selects a relevant work type. The interface does not show all 47 catalogue items at once.

## 5. Result Experience

The final result is titled:

- Georgian: `რემონტის წინასწარი ხარჯთაღრიცხვა`
- English: `Preliminary Renovation Estimate`

It shows one calculated amount, not an artificial price range, followed by:

- totals by room;
- totals by category;
- every priced line with quantity, unit price, currency conversion when relevant, and line total;
- a separate `needs review` section for unresolved decisions;
- the preliminary-estimate disclaimer;
- actions for PDF, shareable link, WhatsApp, and consultation.

No name or telephone number is required to calculate, inspect, export, or share an estimate. Those fields appear only after the customer explicitly requests a consultation.

## 6. Application Structure

The existing marketing pages continue to render through the current catch-all page and `public/site.js`. The calculator is implemented as a real React client feature rather than adding a large amount of stateful form logic to the current HTML-string renderer.

Proposed separation:

- the catch-all route chooses between the existing marketing shell and calculator views;
- a small hero entry is rendered by the existing home-page renderer;
- calculator UI components live under a dedicated feature directory;
- the price catalogue, translations, validation rules, dependency rules, calculation engine, persistence client, and export formatting stay in separate modules;
- route handlers own server-only operations such as exchange-rate retrieval and durable estimate storage.

Business calculations remain pure functions so they can be tested without a browser or database.

## 7. Catalogue and Versioning

The active catalogue is represented as structured, versioned data and is never duplicated in UI components. Each item includes at least:

- stable item ID;
- category;
- Georgian and English labels;
- unit;
- source currency;
- unit price in minor units or an equivalent lossless numeric representation;
- active/deprecated status;
- inclusion and customer-note metadata.

The initial catalogue version is immutable after estimates have used it. A future price change creates a new version instead of silently changing old estimates. Deprecated IDs remain readable for historical estimates but cannot be selected in new calculations.

## 8. Calculation Model

All arithmetic is deterministic and performed without floating-point money drift. GEL lines use:

`line total = validated quantity × confirmed GEL unit price`

USD services retain both the original USD calculation and the converted GEL value. `DS-001` includes `AR-001`, so both cannot be charged together for the same project.

The city coefficient is `1.0` for both Tbilisi and Batumi in version 1. VAT is not present anywhere in the calculation or UI.

Zero-quantity lines are omitted. Negative, non-numeric, or structurally impossible quantities are rejected. Unknown or inactive IDs cannot enter a new estimate.

## 9. Dependencies, Overrides, and Double-Counting

Dependencies are first-class calculation rules, not warning text added after the calculation.

The important behaviors include:

- `FL-002` creates `FL-005` for the same room with the same default area;
- editing `FL-002` continues to update an untouched automatic `FL-005`;
- manually editing `FL-005` stops that synchronization and exposes a reset action;
- `FL-005` cannot cover less area than `FL-002`;
- removing `FL-002` removes only an untouched auto-created `FL-005`, not an independently selected or manually edited one;
- `CE-003` replaces `CE-001`/`CE-002` over the same ceiling area and does not add a duplicate `EL-003` charge for its included LED system;
- `WT-001` is a separate mandatory line for relevant wet-zone wall or floor finishes;
- `EL-006` and `EL-011` are paired for a new electrical panel, while breakers and RCDs remain separate components;
- `PLB-012` reuses or requests `PLB-008` and never duplicates its included standard mixer;
- `PLB-014` reuses or requests `PLB-013` and remains separate final bathtub installation labor.

The UI marks automatic lines and explains why they appeared. It prevents duplicates before calculating totals.

## 10. Unknown and Manual-Review Work

An `I don't know / advise me` choice adds no money. It records a structured `needs_review` entry with the room, category, question, and any note.

For an old or partially renovated property, demolition is never estimated from the removed `DM-001`. It appears as manual-review work. The final estimate, PDF, share link, and WhatsApp payload all preserve unresolved entries.

## 11. Exchange Rate

Architecture and design services are stored and displayed in USD and converted to GEL using the current official National Bank of Georgia exchange rate retrieved on the server.

Every completed calculation stores:

- USD amount;
- GEL equivalent;
- exact rate;
- source;
- retrieval timestamp.

If the official rate is temporarily unavailable and there is no safely cached official value, the calculator does not guess. GEL conversion is marked unavailable and completing a shareable immutable estimate is blocked until the rate can be fixed.

## 12. Draft and Durable Storage

Browser storage is used only for the in-progress device-local wizard draft. It is namespaced and schema-versioned so incompatible drafts can be detected and safely reset.

Durable shareable estimates use Cloudflare D1 through a small server-side repository. The logical `DB` binding is declared in `.openai/hosting.json`. R2 is not required in version 1 because PDFs are generated from the stored estimate data rather than retained as server files.

Each saved estimate is an immutable snapshot containing:

- opaque public ID;
- creation timestamp;
- locale;
- project and room input;
- selected items and quantities;
- automatic/manual provenance;
- unresolved entries;
- price-list version and exact unit prices;
- exchange-rate snapshot;
- room/category subtotals and grand total;
- calculation-schema version.

Only the opaque public ID is accepted on the read route. Public snapshots contain no contact details. A consultation request is a separate explicit action and is not part of the public estimate payload.

## 13. PDF, Link, and WhatsApp

All three outputs use the same normalized estimate snapshot to avoid inconsistent totals.

- PDF is generated client-side from the immutable snapshot and includes the brand, calculation date, detailed lines, unresolved work, exchange rate, and disclaimer.
- Share creates the D1 snapshot and returns a public calculator-result URL.
- WhatsApp creates a concise bilingual-safe message with project facts, room/category totals, grand total, unresolved work, and the share URL when available.

The output formatter is tested independently from the UI.

## 14. Localization and Accessibility

Georgian and English share the same catalogue IDs, dependency engine, and arithmetic. Only customer-facing strings differ.

Every field has a real label, unit, description where needed, keyboard-operable controls, and a linked inline error. On submit, focus moves to an error summary when validation fails. Dynamic dependency notices are announced without disrupting the customer. Contrast and focus states remain visible on the paper, dark, and acid backgrounds.

## 15. Failure Handling

- Invalid input stays beside the relevant field and does not silently mutate another value.
- A room-area mismatch produces an explicit warning and lets the customer correct the input.
- A stale or incompatible local draft can be reset, never partially interpreted.
- A failed exchange-rate request never falls back to an invented rate.
- A failed share request leaves the completed local estimate usable for review and PDF, and offers retry.
- An unknown public estimate ID returns a localized not-found state.
- Old saved snapshots are rendered from their stored prices even after the current catalogue changes.

## 16. Testing and Acceptance

Implementation follows test-driven development. The test suite must cover:

- all 47 active prices and the two inactive IDs;
- money and currency-conversion arithmetic;
- every dependency, override, reset, and double-counting rule;
- room/category subtotals and final total;
- invalid values, impossible areas, inactive/unknown IDs, and `needs_review` behavior;
- immutable snapshot serialization and old-version rendering;
- PDF/WhatsApp formatting from the same snapshot;
- Georgian and English route/copy parity;
- hero handoff, wizard progression, refresh persistence, back navigation, and mobile layout;
- keyboard use, labels, error focus, and reduced-motion behavior;
- both the Vinext/Sites and Vercel production builds already supported by the repository.

The finished feature is visually inspected in a real browser at desktop and mobile sizes. No completion claim is made until tests and both production builds pass from a clean run.

## 17. Non-Goals for Version 1

- a full administrative dashboard;
- user accounts or estimate history tied to a person;
- payment or booking;
- pricing for demolition or unconfirmed premium upgrades;
- small standalone-job pricing;
- automatic site-assessment replacement;
- stored PDF blobs.

The data structures are intentionally versioned so an administrative price editor can be added later without rewriting the calculation engine.
