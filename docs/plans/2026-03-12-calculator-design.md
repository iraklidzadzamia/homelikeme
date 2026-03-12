# Calculator Redesign Design

**Date:** 2026-03-12

**Goal:** Replace the placeholder calculator pricing and fields with the confirmed business rules for construction, topography, geology, and renovation, and route completed calculator requests through a structured WhatsApp message.

## Context

The current calculator is implemented in a single modal on both [index.html](/Users/iraklidzadzamia/Desktop/sites/homelikeme/index.html) and [index.ge.html](/Users/iraklidzadzamia/Desktop/sites/homelikeme/index.ge.html), with pricing and logic hardcoded in [script.js](/Users/iraklidzadzamia/Desktop/sites/homelikeme/script.js). Several current values are placeholders and some required business branches do not exist yet.

## Agreed Product Direction

- Keep the existing modal-based calculator UI.
- Expand the current modal with conditional field groups instead of replacing it with a wizard.
- Use `₾` as the only currency.
- Remove the email field completely from the calculator lead form.
- Keep the main-page WhatsApp CTA as a separate direct-contact action.
- Make the calculator submit action open WhatsApp with a structured message containing customer contact details, selected options, calculation breakdown, and final total or an `individual estimate` marker.

## Information Architecture

### Tab 1: `მშენებლობა`

Base fields:

- House area in m²
- Frame type:
  - `შავი კარკასი`
  - `თეთრი კარკასი`
- Materials mode:
  - `ჩვენი მასალებით`
  - `მხოლოდ ხელობა`

Construction extras:

- `არქიტექტურული/კონსტრუქციული პროექტი`
- `ბასეინი`
- `ტოპოგრაფია`
- `გეოლოგია`

Special note:

- When `შავი კარკასი` + `ჩვენი მასალებით` is selected, the UI must visibly note that reinforcement and concrete are provided by the client: `არმატურა და ბეტონი უზრუნველყოფს დამკვეთი`.

#### `ტოპოგრაფია` subform

When topography is enabled, show a nested selector:

- `სრული ტოპოგადაღება`
- `წერტილების დაკვალვა`

For `სრული ტოპოგადაღება`, show:

- Plot area in m²
- Terrain complexity:
  - `მარტივი`
  - `საშუალო`
  - `რთული`

For `წერტილების დაკვალვა`, show:

- Number of points

#### `გეოლოგია` subform

When geology is enabled, show:

- Number of drilling points
- Depth per point in meters
- Soil type:
  - `თიხა/ქვიშა`
  - `ნახევრადკლდოვანი`
  - `კლდოვანი`
- Report type:
  - `მარტივი`
  - `სრული`

### Tab 2: `რემონტი`

Mode switch:

- `ჩვენი პროექტით`
- `თქვენი პროექტით`

For `ჩვენი პროექტით`, show:

- Area in m²
- Finish level:
  - `ეკონომ`
  - `სტანდარტი`
  - `პრემიუმი`
- Optional `ინტერიერის დიზაინი`

For `თქვენი პროექტით`, show separate numeric fields for all supported labor items. All filled values are summed:

- Tile area
- Gypsum board area
- Wall finish / paint area
- Laminate area
- Floor screed area
- Electrical points
- Plumbing points
- Built-in plumbing points

## Pricing Rules

### Construction

- `შავი კარკასი`, `ჩვენი მასალებით`: `200 ₾/მ²`
- `შავი კარკასი`, `მხოლოდ ხელობა`: `115 ₾/მ²`
- `თეთრი კარკასი`, `ჩვენი მასალებით`: `750 ₾/მ²`
- `თეთრი კარკასი`, `მხოლოდ ხელობა`: `350 ₾/მ²`
- `არქიტექტურული/კონსტრუქციული პროექტი`: `85 ₾/მ²`
- `ბასეინი`: `30 000 ₾`

### Topography

#### Full topographic survey

| Plot area | Simple | Medium | Complex |
| --- | --- | --- | --- |
| `0-500 მ²` | `600 ₾` | `750 ₾` | `900 ₾` |
| `500-1000 მ²` | `800 ₾` | `1000 ₾` | `1200 ₾` |
| `1000-5000 მ²` | `1000 ₾` | `1250 ₾` | `1500 ₾` |

Rules:

- Above `5000 მ²` becomes `individual estimate`

#### Point staking

- Up to `4` points: `300 ₾`
- Up to `10` points: `350 ₾`
- Up to `15` points: `400 ₾`
- Up to `20` points: `450 ₾`
- Up to `30` points: `500 ₾`

Rules:

- Above `30` points becomes `individual estimate`

### Geology

Formula:

`points × depth × soil-rate + report-rate`

Soil rates:

- `თიხა/ქვიშა`: `100 ₾/მ`
- `ნახევრადკლდოვანი`: `160 ₾/მ`
- `კლდოვანი`: `265 ₾/მ`

Report rates:

- `მარტივი`: `2000 ₾`
- `სრული`: `5000 ₾`

### Renovation

#### `ჩვენი პროექტით`

- `ეკონომ`: `400 ₾/მ²`
- `სტანდარტი`: `550 ₾/მ²`
- `პრემიუმი`: `700 ₾/მ²`
- `ინტერიერის დიზაინი`: `55 ₾/მ²`

#### `თქვენი პროექტით`

Area-based labor:

- Tile: `100 ₾/მ²`
- Gypsum board: `20 ₾/მ²`
- Wall finish / paint: `30 ₾/მ²`
- Laminate: `15 ₾/მ²`
- Floor screed: `20 ₾/მ²`

Point-based labor:

- Electrical: `30 ₾/წერტილი`
- Plumbing: `100 ₾/წერტილი`
- Built-in plumbing: `200 ₾/წერტილი`

## Calculation Behavior

- Recalculate the total on every relevant input change.
- Show a running summary/breakdown of selected services and their line-item totals.
- If a selected service has missing required fields, that service must not produce a numeric line item until the missing inputs are provided.
- If a selected service falls into an unsupported range, show `ინდივიდუალური გაანგარიშება` instead of a numeric amount for that line item and for the total.

## Lead Submission Behavior

Lead form fields:

- Name: required
- Phone: required

The calculator no longer includes an email field.

Submit behavior:

- Build a structured WhatsApp message
- Include:
  - customer name
  - customer phone
  - active tab and mode
  - all selected options and entered quantities
  - calculation breakdown
  - final total or `individual estimate`
- Open WhatsApp with the prefilled message
- The user manually sends the message from WhatsApp

## Validation Rules

- Name and phone are always required before submit.
- Any enabled subservice must have its own required fields filled before submit.
- Optional numeric fields left empty in renovation labor mode are treated as zero and omitted from the summary.
- Invalid or out-of-range topography cases still allow submission, but the total must be labeled as `individual estimate`.

## Localization Notes

- The Georgian calculator must use Georgian labels and helper text.
- The English calculator must mirror the same logic and field structure.
- Shared logic should stay consistent between both pages.
