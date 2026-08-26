# Renovation Calculator Master Update Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the existing bilingual Home Like Me calculator to the final Master Specification, including confirmed prices, geometry automation, per-m² results, and a seven-day PDF-to-WhatsApp handoff.

**Architecture:** Preserve the current React wizard and pure calculation engine. Extend versioned domain modules first, then UI and outputs, and keep persistence behind runtime-specific repository interfaces so Vinext/Sites can use D1/R2 while native Next.js/Vercel can use its configured object store. Personal handoff data remains separate from anonymous estimate snapshots and expires after seven days.

**Tech Stack:** Next.js 16, React 19, TypeScript 5.9, Vinext/Vite, Vitest/Testing Library, Cloudflare D1/R2, Vercel object storage, PDF-lib, National Bank of Georgia rate API.

## Global Constraints

- Production branch is `main`; publish with `git push origin main` only after all verification passes.
- Georgian is primary and English is available at `/en/calculator`.
- No registration, phone number, customer account, payment, admin dashboard, or customer-facing history.
- `project_area` is explicit and is always the denominator for GEL/m² and USD/m².
- PDF, customer name, and property address expire after exactly seven days.
- No unconfirmed prices: structural design remains unpriced and outside calculator v1.
- Keep both `npm run build` and `npm run build:vercel` passing.

---

### Task 1: Consolidate catalogue and website pricing

**Files:**
- Modify: `lib/calculator/catalog.ts`
- Modify: `lib/calculator/copy.ts`
- Modify: `tests/calculator/fixtures/confirmed-prices.ts`
- Modify: `tests/calculator/catalog.test.ts`
- Modify: `tests/calculator/copy.test.ts`
- Modify: `public/site.js`
- Modify: `tests/copy.test.mjs`

**Interfaces:**
- Produces active catalogue records for `EL-012`, `EL-013`, `CE-005`, `DR-004`, and `DR-005`.
- Updates `EL-010` to RCCB at 75 GEL.
- Produces marketing prices of 20 USD/m² for interior design and 10 USD/m² for architecture.

- [ ] **Step 1: Write failing catalogue and copy tests**

Assert the exact new tuple set and bilingual labels:

```ts
expect(getCatalogItem("EL-010")).toMatchObject({ price: 75, unit: "piece" });
expect(getCatalogItem("EL-012")).toMatchObject({ price: 230, unit: "piece" });
expect(getCatalogItem("EL-013")).toMatchObject({ price: 75, unit: "piece" });
expect(getCatalogItem("CE-005")).toMatchObject({ price: 10, unit: "m2" });
expect(getCatalogItem("DR-004")).toMatchObject({ price: 100, unit: "segment" });
expect(getCatalogItem("DR-005")).toMatchObject({ price: 275, unit: "segment" });
```

- [ ] **Step 2: Run focused tests and verify RED**

Run: `npx vitest run tests/calculator/catalog.test.ts tests/calculator/copy.test.ts tests/calculator/fixtures/confirmed-prices.ts`

- [ ] **Step 3: Update catalogue, units, customer notes, and marketing copy**

Add `segment` to `CatalogUnit`, central copy, and formatter maps. Preserve `EL-005` and `DM-001` as deprecated. Remove the fixed 25 USD/m² architecture-plus-structure marketing price without removing structural design from the general service description.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `npx vitest run tests/calculator/catalog.test.ts tests/calculator/copy.test.ts && node --test tests/copy.test.mjs`

- [ ] **Step 5: Commit**

```bash
git add lib/calculator/catalog.ts lib/calculator/copy.ts tests/calculator/fixtures/confirmed-prices.ts tests/calculator/catalog.test.ts tests/calculator/copy.test.ts public/site.js tests/copy.test.mjs
git commit -m "feat: align calculator master price list"
```

### Task 2: Add explicit auto/manual room geometry state

**Files:**
- Modify: `lib/calculator/snapshot.ts`
- Modify: `lib/calculator/state.ts`
- Modify: `lib/calculator/draft.ts`
- Modify: `lib/server/estimate-api.ts`
- Modify: `components/calculator/steps/RoomsStep.tsx`
- Modify: `lib/calculator/copy.ts`
- Test: `tests/calculator/state.test.ts`
- Test: `tests/calculator/draft.test.ts`
- Test: `tests/calculator/project-rooms.test.tsx`
- Test: `tests/calculator/estimate-api.test.ts`

**Interfaces:**
- Adds `wallAreaSource: "auto" | "manual"` and `ceilingAreaSource: "auto" | "manual"` to `EstimateRoom`.
- Produces reducer actions `room/reset-wall-area` and `room/reset-ceiling-area`.

- [ ] **Step 1: Write failing reducer and hydration tests**

Cover these transitions:

```ts
floorArea: "10" -> wallArea: "30", ceilingArea: "10"
manual wallArea: "27" -> later floorArea: "12" keeps wallArea: "27"
reset wall -> wallArea: "36", wallAreaSource: "auto"
manual ceilingArea: "11" -> later floorArea: "12" keeps ceilingArea: "11"
reset ceiling -> ceilingArea: "12", ceilingAreaSource: "auto"
```

- [ ] **Step 2: Run focused tests and verify RED**

Run: `npx vitest run tests/calculator/state.test.ts tests/calculator/draft.test.ts tests/calculator/project-rooms.test.tsx tests/calculator/estimate-api.test.ts`

- [ ] **Step 3: Implement geometry synchronization and backward-compatible hydration**

Old drafts/snapshots without source fields infer `manual` when a value differs from its calculated default and `auto` otherwise. Room renaming and type changes must leave geometry and work selections intact.

- [ ] **Step 4: Normalize numeric entry without leading zeroes**

Use blank generic inputs and a shared input normalizer that turns `01` into `1`, preserves a decimal separator, and keeps intentional default quantity `1` for towel rails and master switch.

- [ ] **Step 5: Run focused tests and verify GREEN**

Run: `npx vitest run tests/calculator/state.test.ts tests/calculator/draft.test.ts tests/calculator/project-rooms.test.tsx tests/calculator/estimate-api.test.ts`

- [ ] **Step 6: Commit**

```bash
git add lib/calculator/snapshot.ts lib/calculator/state.ts lib/calculator/draft.ts lib/server/estimate-api.ts components/calculator/steps/RoomsStep.tsx lib/calculator/copy.ts tests/calculator/state.test.ts tests/calculator/draft.test.ts tests/calculator/project-rooms.test.tsx tests/calculator/estimate-api.test.ts
git commit -m "feat: add automatic room surface estimates"
```

### Task 3: Implement confirmed dependencies and allocation rules

**Files:**
- Modify: `lib/calculator/dependencies.ts`
- Modify: `lib/calculator/validation.ts`
- Modify: `lib/calculator/applicability.ts`
- Modify: `lib/calculator/state.ts`
- Modify: `components/calculator/steps/CeilingsStep.tsx`
- Modify: `components/calculator/steps/DoorsDecorStep.tsx`
- Modify: `components/calculator/steps/ElectricalStep.tsx`
- Modify: `components/calculator/steps/SurfacesStep.tsx`
- Modify: `lib/calculator/copy.ts`
- Test: `tests/calculator/dependencies.test.ts`
- Test: `tests/calculator/validation.test.ts`
- Test: `tests/calculator/work-steps.test.tsx`

**Interfaces:**
- `WT-001` keeps combined floor and wall waterproofing provenance while exposing one total quantity.
- `CE-005` participates in mutually exclusive ceiling allocation.
- `DR-004` and `DR-005` accept independent whole segment quantities.

- [ ] **Step 1: Write failing dependency tests**

Test wet-room defaults exactly:

```ts
FL-003 or FL-004 -> floor waterproofing = room.floorArea
WL-004 or WL-005 -> wall waterproofing = selected wall tile area
both -> WT-001 quantity = floor component + wall component
dry room -> no automatic WT-001
manual adjusted WT-001 remains positive and cannot be removed while a source finish remains
```

- [ ] **Step 2: Write failing allocation and curtain-track tests**

Verify `CE-001..CE-005` summed finish area does not exceed `ceilingArea`, segment quantities must be positive integers, and standard/concealed tracks may coexist in the same room.

- [ ] **Step 3: Run focused tests and verify RED**

Run: `npx vitest run tests/calculator/dependencies.test.ts tests/calculator/validation.test.ts tests/calculator/work-steps.test.tsx`

- [ ] **Step 4: Implement minimal dependency metadata and UI**

Preserve dependency provenance through edits and resets. Show floor/wall waterproofing components in the customer notice while keeping one catalogue line and total. Add RCCB, master switch, voltage relay, loft ceiling, and curtain-track controls with the confirmed notes and default quantities.

- [ ] **Step 5: Run focused tests and verify GREEN**

Run: `npx vitest run tests/calculator/dependencies.test.ts tests/calculator/validation.test.ts tests/calculator/work-steps.test.tsx`

- [ ] **Step 6: Commit**

```bash
git add lib/calculator/dependencies.ts lib/calculator/validation.ts lib/calculator/applicability.ts lib/calculator/state.ts components/calculator/steps/CeilingsStep.tsx components/calculator/steps/DoorsDecorStep.tsx components/calculator/steps/ElectricalStep.tsx components/calculator/steps/SurfacesStep.tsx lib/calculator/copy.ts tests/calculator/dependencies.test.ts tests/calculator/validation.test.ts tests/calculator/work-steps.test.tsx
git commit -m "feat: implement final calculator dependencies"
```

### Task 4: Strengthen result hierarchy and per-m² calculations

**Files:**
- Modify: `lib/calculator/money.ts`
- Modify: `lib/calculator/snapshot.ts`
- Modify: `lib/calculator/outputs.ts`
- Modify: `components/calculator/EstimateResult.tsx`
- Modify: `components/calculator/calculator.module.css`
- Modify: `lib/calculator/copy.ts`
- Test: `tests/calculator/money.test.ts`
- Test: `tests/calculator/snapshot.test.ts`
- Test: `tests/calculator/outputs.test.ts`
- Test: `tests/calculator/result.test.tsx`

**Interfaces:**
- Adds immutable snapshot fields `pricePerM2GelTetri` and `pricePerM2UsdCents`.
- Calculates USD/m² from the whole GEL total using the estimate's stored `gelPerUsd` snapshot.

- [ ] **Step 1: Write failing arithmetic and snapshot tests**

For `totalTetri = 8_240_000`, `project_area = 80`, and `gelPerUsd = 2.71`, assert 1,030 GEL/m² and the correctly rounded USD/m² value. Assert area zero is rejected and old snapshots use their stored values/rate.

- [ ] **Step 2: Run focused tests and verify RED**

Run: `npx vitest run tests/calculator/money.test.ts tests/calculator/snapshot.test.ts tests/calculator/outputs.test.ts tests/calculator/result.test.tsx`

- [ ] **Step 3: Implement lossless per-m² helpers and result fields**

The prominent result summary must render total, GEL/m², and approximate USD/m² before breakdowns. Include the same fields in normalized text/PDF models.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `npx vitest run tests/calculator/money.test.ts tests/calculator/snapshot.test.ts tests/calculator/outputs.test.ts tests/calculator/result.test.tsx`

- [ ] **Step 5: Commit**

```bash
git add lib/calculator/money.ts lib/calculator/snapshot.ts lib/calculator/outputs.ts components/calculator/EstimateResult.tsx components/calculator/calculator.module.css lib/calculator/copy.ts tests/calculator/money.test.ts tests/calculator/snapshot.test.ts tests/calculator/outputs.test.ts tests/calculator/result.test.tsx
git commit -m "feat: show estimate cost per square metre"
```

### Task 5: Create branded PDF generation and seven-day storage contracts

**Files:**
- Create: `lib/calculator/pdf.ts`
- Create: `lib/server/pdf-storage.ts`
- Create: `lib/server/handoff-api.ts`
- Create: `app/api/estimate-handoffs/route.ts`
- Create: `app/api/estimate-handoffs/[id]/pdf/route.ts`
- Create: `app/api/cleanup/route.ts`
- Modify: `db/schema.ts`
- Create: `db/migrations/0002_create_estimate_handoffs.sql`
- Modify: `worker/index.ts`
- Modify: `.openai/hosting.json`
- Modify: `vercel.json`
- Modify: `package.json`
- Test: `tests/calculator/pdf.test.ts`
- Create: `tests/calculator/handoff-api.test.ts`
- Create: `tests/calculator/pdf-storage.test.ts`

**Interfaces:**
- `generateEstimatePdf(input): Promise<Uint8Array>` creates a real `application/pdf` document with embedded Georgian-capable font.
- `PdfStorage.put/get/delete` hides R2/Vercel implementation details.
- `POST /api/estimate-handoffs` accepts snapshot, name, and property address and returns `{ pdfUrl, expiresAt }`.
- `GET /api/estimate-handoffs/:id/pdf` returns PDF only before expiry.

- [ ] **Step 1: Write failing PDF content tests**

Assert the PDF starts with `%PDF`, has the correct media type, embeds Home Like Me, customer/address, rooms, all lines/subtotals, per-m² values, `needs_review`, catalogue version, date, and exchange-rate snapshot.

- [ ] **Step 2: Write failing privacy and expiry tests**

Verify generated public IDs are opaque, personal fields are not returned from anonymous estimate APIs, PDF access returns 410 after seven days, and cleanup removes both object bytes and personal metadata while preserving an anonymized estimate snapshot.

- [ ] **Step 3: Run focused tests and verify RED**

Run: `npx vitest run tests/calculator/pdf.test.ts tests/calculator/handoff-api.test.ts tests/calculator/pdf-storage.test.ts`

- [ ] **Step 4: Implement PDF generator and storage adapters**

Use the existing Sanet Georgian font for Georgian glyphs, explicit page breaks, and deterministic formatting. Add D1 metadata plus R2 bytes for Sites and a Vercel adapter behind the same interface. Add a daily cleanup endpoint guarded by the platform's cron secret.

- [ ] **Step 5: Generate and inspect the SQL migration**

The table must contain only opaque IDs, estimate ID, encrypted-or-server-only personal payload, object key, creation timestamp, and expiry timestamp. Add `idx_estimate_handoffs_expires_at` because cleanup queries by expiry.

- [ ] **Step 6: Run focused tests and verify GREEN**

Run: `npx vitest run tests/calculator/pdf.test.ts tests/calculator/handoff-api.test.ts tests/calculator/pdf-storage.test.ts tests/calculator/estimate-repository.test.ts`

- [ ] **Step 7: Commit**

```bash
git add lib/calculator/pdf.ts lib/server/pdf-storage.ts lib/server/handoff-api.ts app/api/estimate-handoffs app/api/cleanup db/schema.ts db/migrations/0002_create_estimate_handoffs.sql worker/index.ts .openai/hosting.json vercel.json package.json package-lock.json tests/calculator/pdf.test.ts tests/calculator/handoff-api.test.ts tests/calculator/pdf-storage.test.ts tests/calculator/estimate-repository.test.ts
git commit -m "feat: generate temporary estimate PDFs"
```

### Task 6: Replace consultation flow with primary WhatsApp PDF handoff

**Files:**
- Modify: `components/calculator/EstimateResult.tsx`
- Modify: `components/calculator/ShareActions.tsx`
- Modify: `components/calculator/calculator.module.css`
- Modify: `lib/calculator/copy.ts`
- Modify: `lib/calculator/outputs.ts`
- Test: `tests/calculator/result.test.tsx`
- Test: `tests/calculator/outputs.test.ts`
- Test: `tests/calculator/accessibility.test.tsx`

**Interfaces:**
- Primary form fields are `customerName` and `propertyAddress` only.
- Successful submission opens WhatsApp with the generated secure PDF URL.

- [ ] **Step 1: Write failing component tests**

Assert result viewing contains no personal fields, the prominent WhatsApp CTA reveals name/address, phone is absent, both fields are required, submitting displays progress, failure preserves the result and offers retry, and success produces a WhatsApp URL containing the temporary PDF link.

- [ ] **Step 2: Run focused tests and verify RED**

Run: `npx vitest run tests/calculator/result.test.tsx tests/calculator/outputs.test.ts tests/calculator/accessibility.test.tsx`

- [ ] **Step 3: Implement the lightweight handoff UI**

Keep secondary print/download available, but make the PDF WhatsApp action visually dominant immediately after the price summary. Do not ask for phone, email, or registration.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `npx vitest run tests/calculator/result.test.tsx tests/calculator/outputs.test.ts tests/calculator/accessibility.test.tsx`

- [ ] **Step 5: Commit**

```bash
git add components/calculator/EstimateResult.tsx components/calculator/ShareActions.tsx components/calculator/calculator.module.css lib/calculator/copy.ts lib/calculator/outputs.ts tests/calculator/result.test.tsx tests/calculator/outputs.test.ts tests/calculator/accessibility.test.tsx
git commit -m "feat: make PDF WhatsApp handoff primary"
```

### Task 7: Full regression, production builds, and deployment

**Files:**
- Modify as failures require; do not add unrelated improvements.
- Update: `tests/e2e/calculator.md`

**Interfaces:**
- Produces one verified `main` commit deployed to `https://homelikeme.vercel.app`.

- [ ] **Step 1: Run complete automated verification**

Run:

```bash
npm test
npm run build
npm run build:vercel
git diff --check
```

- [ ] **Step 2: Verify representative bilingual flows locally**

Check Georgian and English calculator routes, 80 m² project, room mismatch warning, wet-room floor/wall waterproofing, CE-005 allocation, electrical additions, mixed curtain tracks, leading-zero normalization, GEL/USD per m², PDF creation, WhatsApp link, and expired PDF response.

- [ ] **Step 3: Verify responsive and accessible behavior**

Check the existing mobile-first single-column wizard, sticky action, keyboard navigation, focus movement, labels, status/error announcements, and reduced motion.

- [ ] **Step 4: Commit final regression documentation**

```bash
git add tests/e2e/calculator.md
git commit -m "test: verify calculator master update"
```

- [ ] **Step 5: Push production branch**

Run: `git push origin main`

- [ ] **Step 6: Wait for Vercel and verify production**

Require Vercel status success, then verify the public home page, `/calculator`, `/en/calculator`, exchange-rate API, one generated PDF handoff, and its WhatsApp URL before reporting completion.
