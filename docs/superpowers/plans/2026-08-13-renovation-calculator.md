# Renovation Calculator v1 Implementation Plan

> **For Codex:** Execute this plan sequentially with test-driven development. Write and observe a failing test before each behavior change, make the smallest implementation that passes, and commit only the files listed for the completed task.

**Goal:** Build the approved bilingual, room-based turnkey renovation calculator with 47 confirmed price items, immutable estimate snapshots, official USD/GEL conversion, PDF/print, public links, and WhatsApp handoff.

**Architecture:** Keep the current marketing renderer intact and add exact Next routes for a React calculator. Put all business arithmetic in pure TypeScript modules. Use local storage only for the draft, a server route for the official National Bank of Georgia rate, and a D1-backed API intercepted by the existing Cloudflare worker for immutable public snapshots. Keep Vercel builds healthy with an explicit unavailable-storage fallback while the full durable workflow runs on the Sites deployment.

**Tech stack:** Next 16, React 19, TypeScript, CSS Modules, Vitest, Testing Library, Node test runner, Vinext, Cloudflare Workers/D1, browser print-to-PDF, Playwright browser verification.

**Authoritative documents:**

- `docs/briefs/2026-08-12-renovation-calculator-working-spec.md`
- `docs/plans/2026-08-13-renovation-calculator-design.md`
- official NBG currency feed: `https://nbg.gov.ge/gw/api/ct/monetarypolicy/currencies/en/json/`

---

### Task 1: Add a focused calculator test harness

**Files:**

- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `vitest.config.ts`
- Create: `tests/calculator/setup.ts`
- Create: `tests/calculator/smoke.test.ts`

**Step 1: Write the failing smoke test**

Create a test that imports `CALCULATOR_SCHEMA_VERSION` from the not-yet-created calculator core and expects version `1`.

**Step 2: Prove it fails**

Run `npx vitest run tests/calculator/smoke.test.ts`. Expected result: module-not-found failure.

**Step 3: Add only the test tooling**

Install Vitest, jsdom, Testing Library, and user-event as development dependencies. Add `test:calculator` and include it in the main `test` command without removing the existing Node tests.

**Step 4: Add the minimal version export**

Create `lib/calculator/version.ts` with `CALCULATOR_SCHEMA_VERSION = 1`.

**Step 5: Verify**

Run the focused smoke test and the existing Node tests. Both must pass.

**Step 6: Commit**

Commit as `test: add calculator test harness`.

### Task 2: Encode and audit the confirmed catalogue

**Files:**

- Create: `lib/calculator/types.ts`
- Create: `lib/calculator/catalog.ts`
- Create: `tests/calculator/fixtures/confirmed-prices.ts`
- Create: `tests/calculator/catalog.test.ts`

**Step 1: Write independent catalogue expectations**

The fixture must enumerate all 47 active IDs with unit, currency, and exact price, plus deprecated `EL-005` and `DM-001`. Do not generate the expectation from the production catalogue.

**Step 2: Write failing catalogue tests**

Assert:

- exactly 47 active items;
- exactly two deprecated items;
- every expected ID, unit, price, and currency matches;
- IDs are unique;
- `CE-003` is `80 GEL/m²`, `PLB-012` is `650 GEL/piece`, and `PLB-014` is `100 GEL/piece`;
- no active item has a missing translation or price;
- inactive IDs are not returned by the selectable catalogue helper.

**Step 3: Prove the tests fail**

Run `npm run test:calculator -- tests/calculator/catalog.test.ts`.

**Step 4: Implement structured catalogue data**

Use stable IDs, category, localized labels and notes, unit, currency, integer unit price, inclusion metadata, and active state. Export `CATALOG_VERSION = "2026-08-13.v1"` and lookup/selectable helpers.

**Step 5: Verify and commit**

Run the catalogue suite, then commit as `feat: add confirmed calculator catalogue`.

### Task 3: Implement lossless quantities, money, and baseline validation

**Files:**

- Create: `lib/calculator/money.ts`
- Create: `lib/calculator/validation.ts`
- Create: `tests/calculator/money.test.ts`
- Create: `tests/calculator/validation.test.ts`

**Step 1: Write failing arithmetic tests**

Cover decimal square metres, pieces, linear metres, GEL lines, USD conversion with a four-decimal official rate, consistent half-up rounding to tetri, and formatted Georgian/English output.

Example acceptance:

```ts
expect(calculateGelLine({ unitPriceGel: 75, quantity: "20" })).toBe(150_000);
expect(convertUsdLine({ unitPriceUsd: 10, quantity: "20", gelPerUsd: "2.6281" })).toBe(52_562);
```

**Step 2: Write failing validation tests**

Reject negative, empty, non-numeric, overly precise, inactive, and unknown inputs. Accept zero only as an omitted line. Warn, rather than silently changing data, when selected room surface totals exceed known room dimensions.

**Step 3: Prove failure, then implement**

Represent entered quantities with integer scaled units and monetary totals in tetri. Never use binary floating-point values as stored money.

**Step 4: Verify and commit**

Run both focused suites and commit as `feat: add calculator money and validation core`.

### Task 4: Build dependency and exclusion rules

**Files:**

- Create: `lib/calculator/dependencies.ts`
- Create: `tests/calculator/dependencies.test.ts`

**Step 1: Write failing behavioral tests**

Cover every confirmed rule:

- `FL-002 → FL-005` creation, synchronization, manual override, reset, minimum area, duplicate prevention, and removal semantics;
- `DS-001` excludes duplicate `AR-001`;
- `CE-003` replaces basic ceiling coverage and excludes its included `EL-003`;
- wet-zone finish requires separate `WT-001`;
- new panel pairs `EL-006` with `EL-011`, leaving `EL-009` and `EL-010` separate;
- `PLB-012` reuses or requests `PLB-008` and includes the standard mixer;
- `PLB-014` reuses or requests `PLB-013`;
- `WL-003` composes with the chosen final wall finish;
- no rule creates the same room/item line twice.

**Step 2: Prove the suite fails**

Run the dependency test alone.

**Step 3: Implement a pure rule engine**

Return a new normalized selection state plus localized notices. Store provenance as `manual`, `automatic`, or `automatic-overridden` so removal and reset behavior is deterministic.

**Step 4: Verify and commit**

Run catalogue, validation, and dependency tests together. Commit as `feat: implement calculator dependencies`.

### Task 5: Calculate estimates and create immutable snapshots

**Files:**

- Create: `lib/calculator/calculate.ts`
- Create: `lib/calculator/snapshot.ts`
- Create: `tests/calculator/calculate.test.ts`
- Create: `tests/calculator/snapshot.test.ts`

**Step 1: Write failing totals tests**

Cover line totals, room subtotals, category subtotals, GEL total, original USD total, Tbilisi/Batumi coefficient `1.0`, zero-line omission, and the confirmed Herringbone example total of `3,100 GEL` for 20 m².

**Step 2: Write failing snapshot tests**

Assert the snapshot contains calculation ID, timestamp, locale, schema version, price-list version, exact unit prices, rate/source/timestamp, project, rooms, selections, provenance, unresolved entries, subtotals, and total. Assert deserialization renders stored prices rather than the current catalogue.

**Step 3: Implement pure calculation and snapshot builders**

`needs_review` entries add no money. Old/partially renovated initial state adds a demolition-review entry without selecting deprecated `DM-001`.

**Step 4: Verify and commit**

Run all calculator-core suites and commit as `feat: calculate immutable renovation estimates`.

### Task 6: Add bilingual copy and the hero calculator entry

**Files:**

- Modify: `public/site.js`
- Modify: `public/site.css`
- Create: `lib/calculator/copy.ts`
- Create: `tests/calculator/hero-entry.test.ts`
- Create: `tests/calculator/copy.test.ts`

**Step 1: Write failing copy and markup tests**

Assert Georgian and English have the same calculator keys. Assert the home hero contains a compact GET form with area, city, initial-state fields, correct localized action (`/calculator` or `/en/calculator`), and no full wizard markup.

**Step 2: Prove failure**

Run the two focused tests.

**Step 3: Implement the hero entry**

Preserve the video and current split layout. Place the form below the hero description, use real labels, and carry query parameters to the calculator. On mobile stack controls without covering the main heading or video caption.

Do not change the existing marketing package prices in this task; the calculator catalogue describes itemized standard work and has its own explicit scope.

**Step 4: Verify and commit**

Run copy, hero, and existing marketing regression tests. Commit as `feat: add calculator entry to home hero`.

### Task 7: Scaffold exact calculator routes and accessible application shell

**Files:**

- Create: `app/calculator/page.tsx`
- Create: `app/en/calculator/page.tsx`
- Create: `components/calculator/CalculatorApp.tsx`
- Create: `components/calculator/CalculatorHeader.tsx`
- Create: `components/calculator/Progress.tsx`
- Create: `components/calculator/Summary.tsx`
- Create: `components/calculator/calculator.module.css`
- Create: `tests/calculator/routes.test.tsx`
- Create: `tests/calculator/shell.test.tsx`

**Step 1: Write failing route and shell tests**

Assert the exact routes render without `public/site.js`, set the correct language, show eight localized progress labels, expose a skip target, and display a zero initial total.

**Step 2: Implement the shell**

Create a client component with reducer-owned state. Desktop uses working column plus sticky summary. Mobile uses one column plus sticky bottom total/action. Reuse existing brand tokens and visible focus styles.

**Step 3: Verify and commit**

Run focused component tests and both production builds. Commit as `feat: add calculator application shell`.

### Task 8: Implement project, room, and draft-state flow

**Files:**

- Create: `lib/calculator/state.ts`
- Create: `lib/calculator/draft.ts`
- Create: `components/calculator/steps/ProjectStep.tsx`
- Create: `components/calculator/steps/RoomsStep.tsx`
- Create: `tests/calculator/state.test.ts`
- Create: `tests/calculator/draft.test.ts`
- Create: `tests/calculator/project-rooms.test.tsx`

**Step 1: Write failing state tests**

Cover query-parameter hydration, Tbilisi/Batumi only, initial property state, optional AR/DS rules, room add/rename/delete, floor/wall/ceiling/perimeter quantities, and stable room IDs.

**Step 2: Write failing persistence tests**

Use a namespaced, schema-versioned draft. Restore a valid refresh draft; reject and offer reset for invalid or incompatible data; never treat local storage as a completed public estimate.

**Step 3: Implement minimal UI and reducer behavior**

Set initial focus on the step heading and preserve data during back/forward navigation.

**Step 4: Verify and commit**

Run focused reducer, persistence, and component suites. Commit as `feat: add project rooms and draft persistence`.

### Task 9: Implement the five work-selection steps

**Files:**

- Create: `components/calculator/steps/RoomWorkStep.tsx`
- Create: `components/calculator/steps/SurfacesStep.tsx`
- Create: `components/calculator/steps/CeilingsStep.tsx`
- Create: `components/calculator/steps/PlumbingStep.tsx`
- Create: `components/calculator/steps/ElectricalStep.tsx`
- Create: `components/calculator/steps/DoorsDecorStep.tsx`
- Create: `components/calculator/AutomaticLineNotice.tsx`
- Create: `tests/calculator/work-steps.test.tsx`

**Step 1: Write failing interaction tests**

Select representative work in multiple rooms, enter quantities, choose `I don't know`, trigger every automatic dependency, override and reset `FL-005`, verify automatic notices, and confirm the sticky total updates.

**Step 2: Implement progressive catalogue-driven controls**

Render selectable items from catalogue/category metadata, never from duplicated inline arrays. Provide room tabs/cards and sensible default quantities from room dimensions while keeping explicit manual override.

**Step 3: Add validation and error focus**

Block forward navigation only for invalid required data. Send focus to an error summary linked to each field. Surface area mismatches as warnings.

**Step 4: Verify and commit**

Run all core and interaction tests. Commit as `feat: add room work selection flow`.

### Task 10: Retrieve and validate the official USD/GEL rate

**Files:**

- Create: `lib/calculator/exchange-rate.ts`
- Create: `app/api/exchange-rate/route.ts`
- Create: `tests/calculator/exchange-rate.test.ts`
- Create: `tests/calculator/exchange-rate-route.test.ts`

**Step 1: Write failing parser tests**

Use a fixed NBG response fixture. Select `USD`, divide by its stated quantity, validate positive finite decimal data, retain the NBG validity date, and reject missing or malformed responses.

**Step 2: Write failing route tests**

Mock the official endpoint. Assert server-side retrieval, a bounded cache policy, source metadata, and a clear `503` without a guessed fallback when no official value exists.

**Step 3: Implement**

Fetch only the official NBG JSON feed. The calculation UI requests a rate only when AR/DS makes USD relevant and displays the rate date/source beside the converted subtotal.

**Step 4: Verify and commit**

Run rate and calculation suites. Commit as `feat: add official NBG exchange rate`.

### Task 11: Render the result and shared output formatters

**Files:**

- Create: `components/calculator/EstimateResult.tsx`
- Create: `components/calculator/EstimateLines.tsx`
- Create: `components/calculator/ShareActions.tsx`
- Create: `lib/calculator/outputs.ts`
- Create: `tests/calculator/result.test.tsx`
- Create: `tests/calculator/outputs.test.ts`

**Step 1: Write failing result tests**

Assert the approved title, one grand total, room/category breakdowns, exact line math, USD conversion, unresolved section, and preliminary disclaimer. No contact fields appear until consultation is requested.

**Step 2: Write failing output tests**

The printable document and WhatsApp formatter must use the same snapshot and contain the same total, project facts, line items, unresolved entries, and rate metadata. WhatsApp uses the configured company number.

**Step 3: Implement result and print stylesheet**

Use a print-only header and layout so the browser action produces a clean PDF with Georgian font support. Keep interactive controls out of print output.

**Step 4: Verify and commit**

Run result/output tests and commit as `feat: add estimate result and exports`.

### Task 12: Add D1 schema and immutable estimate repository

**Files:**

- Modify: `.openai/hosting.json`
- Create: `db/schema.ts`
- Create: `db/migrations/0001_create_estimates.sql`
- Create: `lib/server/estimate-repository.ts`
- Create: `tests/calculator/estimate-repository.test.ts`

**Step 1: Write failing repository contract tests**

Use a fake D1 adapter to assert one prepared SQL statement per call, parameter binding, immutable insert, lookup by opaque ID, no update method, and correct handling of duplicates/not-found records.

**Step 2: Define storage**

Set `d1` to `DB` and keep `r2` null. Define an `estimates` table with opaque text primary key, creation timestamp, schema/catalog versions, locale, total tetri, and canonical snapshot JSON. Add only indexes needed by actual lookup/maintenance queries.

**Step 3: Implement the repository**

Keep binding access at the worker boundary. Initialize schema via separately prepared statements and `batch`, then run `PRAGMA optimize` after schema creation/migration checks.

**Step 4: Verify and commit**

Inspect the SQL, run repository tests, build with Vinext, and commit as `feat: add immutable estimate storage`.

### Task 13: Add the share API and public estimate routes

**Files:**

- Modify: `worker/index.ts`
- Create: `lib/server/estimate-api.ts`
- Create: `app/api/estimates/route.ts`
- Create: `app/api/estimates/[id]/route.ts`
- Create: `app/estimate/[id]/page.tsx`
- Create: `app/en/estimate/[id]/page.tsx`
- Create: `components/calculator/PublicEstimate.tsx`
- Create: `tests/calculator/estimate-api.test.ts`
- Create: `tests/calculator/public-estimate.test.tsx`

**Step 1: Write failing API tests**

Assert POST accepts normalized project input rather than client-supplied totals, applies the current catalogue and official rate server-side, creates a random opaque ID, stores one canonical immutable snapshot, enforces a body-size limit, and rejects invalid/inactive IDs. Assert GET returns only the public snapshot and uses localized `404` behavior for unknown IDs.

**Step 2: Implement the Sites worker endpoints**

Intercept `/api/estimates` and `/api/estimates/:id` before delegating other requests to Vinext. Use the D1 repository and server-side calculation engine.

**Step 3: Add Vercel-safe fallback routes**

The exact Next route handlers return an explicit storage-unavailable response when the Cloudflare worker is not present. They must not pretend that an in-memory or browser-only share link is durable.

**Step 4: Implement public pages**

Fetch by ID, render the stored snapshot without recalculation, and provide print/WhatsApp actions. Never render contact details because they are not stored in the snapshot.

**Step 5: Verify and commit**

Run API/UI tests and both production builds. Commit as `feat: add shareable estimate snapshots`.

### Task 14: Complete responsive, accessibility, and failure-state polish

**Files:**

- Modify: `components/calculator/calculator.module.css`
- Modify: `components/calculator/CalculatorApp.tsx`
- Modify: `components/calculator/ShareActions.tsx`
- Create: `tests/calculator/accessibility.test.tsx`
- Create: `tests/calculator/failures.test.tsx`

**Step 1: Write failing tests**

Cover keyboard-only step changes, visible labels, field/error associations, focus movement, live dependency notices, reduced motion, rate failure, share retry, stale draft reset, public estimate not found, and mobile sticky action behavior.

**Step 2: Implement the states and responsive refinements**

At widths below 800 px, stack all controls, respect safe-area insets, prevent horizontal overflow, and ensure the sticky action does not cover the focused field or final content.

**Step 3: Verify and commit**

Run the complete calculator suite and commit as `fix: polish calculator accessibility and failures`.

### Task 15: Real-browser verification and final regression

**Files:**

- Create: `tests/e2e/calculator.md` with the verified manual/browser scenarios and outcomes
- Modify only files required by defects found during verification

**Step 1: Start the required Sites/Vinext development server**

Use the retained dev server flow from the Sites skill and keep it running during inspection.

**Step 2: Verify desktop Georgian flow**

Start from the hero, pass initial values, create multiple rooms, select Herringbone, observe `FL-005`, complete an estimate, inspect totals, print/PDF layout, and generate WhatsApp text.

**Step 3: Verify desktop English and shared-result flow**

Confirm copy parity, official-rate metadata, durable link creation, reload, and immutable public rendering.

**Step 4: Verify mobile**

Test at approximately 390 × 844: hero readability, full-screen flow, keyboard interaction, sticky total/action, dependency notices, result actions, and no horizontal overflow.

**Step 5: Run fresh automated verification**

Run:

```bash
npm test
npm run build
npm run build:vercel
git diff --check
```

All commands must pass from fresh output. Record exact results in the browser verification document.

**Step 6: Request code review and fix real findings**

Review the implementation against both authoritative documents. Apply only evidence-backed corrections and rerun affected tests.

**Step 7: Commit**

Commit as `test: verify renovation calculator end to end`.

### Task 16: Publish only after local approval

**Files:**

- No expected source changes unless hosting validation finds a real issue

**Step 1: Show the local result to the user**

Provide the local URL and summarize what is and is not available in the Vercel fallback.

**Step 2: Deploy through Sites hosting only when authorized by the user**

Provision the logical `DB` binding, apply/verify the stored schema, publish, then smoke-test the production hero, calculator, rate, save, reload, PDF/print, and WhatsApp flows.

**Step 3: Push Git commits only when explicitly requested**

Local implementation commits do not imply permission to push the branch or replace the existing Vercel deployment.
