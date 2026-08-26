# Renovation Calculator Master Update — Approved Design

**Date:** 2026-08-26  
**Status:** Approved  
**Business sources:** Renovation Calculator Master Specification and Final Conflict Resolution supplied on 2026-08-26

## Goal

Bring the existing Home Like Me calculator up to the final consolidated business specification without rewriting the working product. The customer experience must remain simple: calculate without registration, inspect one clear preliminary total, and provide only a name and property address when sending the estimate to Home Like Me through WhatsApp.

## Chosen approach

Extend the current React calculator, pure calculation modules, versioned catalogue, and server routes. Do not replace the existing site architecture and do not introduce accounts, an admin dashboard, payments, or customer-facing estimate history.

The alternative approaches were rejected:

- a full rewrite would discard tested room, dependency, exchange-rate, and bilingual behavior;
- a browser-only PDF would not provide the required seven-day secure WhatsApp link;
- an external embedded calculator would split the brand, navigation, analytics, and source of truth.

## Customer flow

1. The Georgian or English home-page hero presents a prominent calculator entry.
2. The dedicated `/calculator` or `/en/calculator` wizard collects project area, city, property condition, rooms, surfaces, ceilings, heating, plumbing, electrical work, doors, skirting, and decor.
3. The customer sees the preliminary total, GEL per m², and approximate USD per m² without registration or contact details.
4. A prominent WhatsApp completion action asks only for customer name and property address.
5. The server creates an immutable estimate snapshot and branded PDF, stores the PDF under an opaque temporary reference, and returns a secure link valid for seven days.
6. WhatsApp opens with the secure PDF link and a concise project summary.
7. The PDF and personal name/address are deleted after seven days. An anonymous price/calculation snapshot may remain for historical integrity.

## Calculation and catalogue architecture

The catalogue remains centralized and versioned. UI components consume catalogue and copy modules; they do not own prices. The update adds or changes `EL-010`, `EL-012`, `EL-013`, `CE-005`, `DR-004`, and `DR-005`, while `EL-005`, demolition, and VAT remain inactive.

Pure modules own:

- money and official National Bank of Georgia currency conversion;
- room geometry defaults and auto/manual provenance;
- floor, wall, and ceiling allocation validation;
- dependency creation and removal;
- wet-room waterproofing;
- `needs_review` entries;
- immutable snapshot creation;
- PDF and WhatsApp output models.

`project_area` is entered explicitly and is the denominator for both per-m² values. Room totals produce a consistency warning but never replace it. Wall area defaults to `floor_area × 3`; ceiling area defaults to floor area; both stop synchronizing after manual edits and expose reset actions.

Wet-room tile selections automatically create separate floor and wall waterproofing components that combine into one priced `WT-001` total. Standard and concealed curtain-track quantities are whole segments and may coexist.

## Storage and privacy

The device-local draft remains in browser storage. Completed estimates use durable server storage. Structured anonymous estimate data stays separate from personal handoff data. Generated PDF bytes live in object storage rather than the database.

Temporary resources store an expiry timestamp. PDF download requires an opaque, unguessable public reference and stops working after expiry. Cleanup deletes expired PDF bytes and customer name/address. The application never places personal data in a public estimate URL or browser analytics payload.

The repository already targets both Vinext/Sites and native Next.js/Vercel. Storage code stays behind small repository interfaces so each runtime can use its supported binding without leaking infrastructure concerns into calculator UI or calculation modules.

## Website pricing

Marketing prices are synchronized to the final catalogue:

- Interior Design + Renders: 20 USD/m²;
- Architecture: 10 USD/m².

The old fixed 25 USD/m² Architecture + Structural Design marketing price is removed. Structural design may remain described as an available service, but no unconfirmed fixed price is invented and it is not added to calculator v1.

## Error handling

- Missing official exchange rate blocks immutable completion rather than inventing a rate.
- Invalid or overlapping quantities remain attached to the responsible room and field.
- A failed PDF upload leaves the calculated result intact and provides retry.
- Expired PDF links show a clear localized expiry state.
- Unknown, custom, or unsafe-to-price configurations become `needs_review` and add no fabricated amount.
- Generic numeric fields start blank and normalize leading zeroes.

## Visual design

The existing warm editorial Home Like Me system remains unchanged: paper background, dark typography, acid-green primary actions, precise borders, and the Sanet Georgian display face. The result hierarchy is strengthened rather than redesigned. Total and per-m² values form the primary summary; WhatsApp becomes the dominant completion action. The mobile experience remains the priority, with touch-friendly room controls and one clear next action at a time.

## Verification

Implementation follows test-driven development. Pure-unit tests cover every price, formula, dependency, auto/manual transition, allocation rule, privacy expiry rule, and output field. Component tests cover bilingual controls, numeric normalization, result hierarchy, and the WhatsApp form. Route/repository tests cover secure creation, retrieval, expiry, and deletion. Both production builds must pass, and the deployed Vercel site must be checked at the public URL before completion is reported.
