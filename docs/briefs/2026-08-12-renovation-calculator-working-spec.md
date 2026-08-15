# Renovation Calculator Working Specification

**Status:** Final consolidated business specification; no business-critical TBD remains  
**Last updated:** 2026-08-16
**Purpose:** Preserve every confirmed renovation-calculator decision, price, override, unresolved rule, and user-facing requirement gathered after the July 2026 site rebuild.

## Authority and precedence

1. This document consolidates Confirmed Specification v1/v2, the FL-002 dependency update, the gap-analysis handoff, the later Confirmed Business Decisions Update, the Heating/Room UX updates of 2026-08-14, Testing Feedback Update #2 with the Wet Room & Wall Area clarification of 2026-08-15, and Testing Feedback Update #3 of 2026-08-16.
2. Later explicit decisions override older statements. `CONFIRMED` is owner-confirmed, `TBD` must not be invented, and `RECOMMENDED` still needs approval when it changes business behavior.
3. The March documents `docs/plans/2026-03-12-calculator-design.md` and `docs/plans/2026-03-12-calculator-implementation.md` are historical. Their renovation prices, single-GEL rule, modal UX, and calculation modes are superseded.
4. Confirmed IDs and prices must not be renamed, reused, or changed without a new owner-approved specification.
5. Missing prices and financial rules must never be inferred by an LLM or developer.

## Product model

### Goal

- Build a customer-facing preliminary renovation estimator for turnkey apartment/house renovation projects.
- The company does not accept standalone laminate, plumbing, electrical, or other small jobs. Line items exist only to calculate a full turnkey project.
- Calculation is by room and selected work, not `project area × one generic renovation rate`.
- Core model:

  `ROOM → WORK ITEM → VARIANT → QUANTITY → UNIT PRICE → LINE TOTAL`

- Default formula:

  `line_total = quantity × unit_price`

### Global turnkey scope

Unless an item explicitly overrides the rule:

`UNIT PRICE = MAIN MATERIAL + STANDARD AUXILIARY MATERIALS + LABOR`

Standard turnkey prices also include:

- Material delivery.
- Carrying materials to the apartment/floor.
- Standard material wastage.
- Construction debris handling/removal.
- Final construction cleaning.

Material wastage is not shown as a separate customer line. Every item must still define `included_scope` and `excluded_scope`, and item-specific scope overrides the global rule.

Confirmed exceptions include:

- `EL-006`: 200 GEL is panel-assembly labor only; panel enclosure and devices are separate.
- `PLB-011`: mounting materials and labor are included; the boiler is excluded and purchased by the customer.
- `PLB-008`: plumbing point only; the physical kitchen sink is excluded.
- `PLB-013`: the bathtub is customer-purchased; the 150 GEL line covers its plumbing point and installation preparation. Final physical installation is the separate `PLB-014 = 100 GEL` line.

### Cities

- Calculator v1 serves Tbilisi and Batumi.
- Both use the same Price List.
- `regional_coefficient = 1.0` for both.

## Homepage and calculator UX

### Confirmed hero model

- A first-time visitor must immediately understand that renovation calculation is available.
- The hero contains a short, prominent calculator block, not the full wizard.
- Suggested starting fields: project area, city, and initial property state.
- CTA:
  - KA: `დაიწყეთ გამოთვლა`
  - EN: `Start estimate`
- The full calculator opens on its own URL/route.
- Mobile uses a full-screen wizard experience.
- Progress survives accidental refresh/navigation; the engineering mechanism is implementation-defined.

Suggested hero heading:

- KA: `გამოთვალეთ თქვენი რემონტის სავარაუდო ღირებულება`
- EN: `Estimate your renovation cost`

### Confirmed wizard principles

- Multi-step wizard with progressive disclosure; never one giant form.
- Customer language must not require construction terminology.
- Confirmed nine-step information architecture:
  1. Project information.
  2. Rooms.
  3. Floors and walls.
  4. Ceilings.
  5. Heating.
  6. Plumbing.
  7. Electrical.
  8. Doors, skirting, and decor.
  9. Estimate.
- “I don’t know / advise me” never silently adds a paid item. It stores `needs_review`, appears under unresolved questions in the estimate, and is included in the WhatsApp handoff.

### Languages

- Calculator v1 supports Georgian and English.
- Labels, names, descriptions, dependency notices, warnings, validation messages, and estimate labels are bilingual-ready.
- Both languages share IDs, prices, calculations, and dependencies; translations never create new Price Items.

## Project and room model

### Confirmed inputs and room behavior

- Project total area.
- City: Tbilisi or Batumi.
- Room count.
- Bedroom count.
- Bathroom/wet-room count.
- Balcony count.
- Ceiling height when needed.
- Independently entered area for every configured room.
- Work items can be configured independently per room.
- The main room-area input is always visible directly on the compact room card. Secondary geometry remains behind a `Room details / ოთახის დეტალები` control.

Confirmed room types:

- Living room.
- Bedroom.
- Kitchen.
- Entrance/hall.
- Bathroom.
- WC/additional wet room.
- Balcony.
- Storage.
- Other/custom room.

Repeated rooms are generated dynamically; the architecture must permit more types later.

- Every room persists an independent `is_wet_room` classification. Bathroom and WC default to `true`; ordinary dry-room types default to `false`; an `Other` room can be explicitly marked as wet.
- Wet-room-only rules use `is_wet_room`, never a hardcoded bathroom type or display-name string.
- The main room Wall Area input alone shows bilingual guidance that wall area is often approximately three times floor area at standard ceiling height. The value remains manually editable, and the helper is not repeated beside individual wall finishes.

### Confirmed room-creation and naming UX

- Room creation uses a compact room manager so the customer can add all spaces without opening one long form per room.
- Detailed geometry is edited in one compact card, accordion, drawer, or equivalent focused editor at a time. All room forms must not remain expanded simultaneously.
- The add-room controls remain easily available while room details are edited.
- Every room keeps a stable internal ID. Changing its type or customer-facing name does not change the ID and must preserve all work selections attached to it.
- Customer-facing room names come from the selected room type. Duplicate standard types use natural numbering (`Bedroom 1`, `Bedroom 2`); a single instance does not require `1`.
- `Other / სხვა სივრცე` accepts an exact custom name, which is then used throughout the calculator.
- The resolved room display name must appear in room setup, every work step, heating, the review, the final estimate, print/PDF, shareable snapshots, and WhatsApp output.
- Deleting a room with geometry or work data requires confirmation because all data attached to that stable room ID will be removed.

Rule ID: `UX-ROOM-AREA-INLINE-001`.

### Geometry behavior engineering may define

- Exact counters and custom-room editing behavior.
- A warning tolerance between project area and summed room areas; never silently alter data.
- Explicit work quantities remain the source of truth for v1. For `PL-001/PL-002`, exact room perimeter is the default when available; otherwise the transparent estimate is `4 × sqrt(room floor area)`, rounded upward to one decimal place. A manual override is persisted and must not be overwritten by later geometry changes.
- Surface-allocation validation should prevent accidental overlapping finish quantities while permitting intentional combinations on distinct parts of a room.

Rule ID: `PLINTH-AUTO-ESTIMATE-001`.

## Master Price List

The catalogue currently contains **58 active confirmed priced IDs** and **2 deprecated historical IDs**. There are no active TBD-price items. `CE-003 = 45 GEL/point` is deprecated and invalid.

| ID | Category | Customer-facing item | Variant | Unit | Unit price | Currency | Status |
| --- | --- | --- | --- | --- | ---: | --- | --- |
| AR-001 | Project / Architecture | არქიტექტურა | optional | m² | 10 | USD | confirmed |
| DS-001 | Design | ინტერიერის დიზაინი და რენდერები | optional; includes AR-001 | m² | 20 | USD | confirmed |
| FL-001 | Flooring | ლამინატი | ჩვეულებრივი დაგება | m² | 75 | GEL | confirmed |
| FL-002 | Flooring | ლამინატი | ნაძვისებური / Herringbone | m² | 130 | GEL | confirmed |
| FL-003 | Flooring | კერამიკული ფილა / მეტლახი | floor | m² | 130 | GEL | confirmed |
| FL-004 | Flooring | კერამოგრანიტი | floor | m² | 180 | GEL | confirmed |
| FL-005 | Flooring | თვითსწორებადი იატაკი | სტანდარტული | m² | 25 | GEL | confirmed |
| FL-006 | Flooring | მოჭიმული იატაკი / სტიაშკა | სტანდარტული | m² | 35 | GEL | confirmed |
| CE-001 | Ceiling | თაბაშირ-მუყაოს ჭერი | ერთდონიანი | m² | 47 | GEL | confirmed |
| CE-002 | Ceiling | თაბაშირ-მუყაოს ჭერი | რთული / მრავალდონიანი | m² | 60 | GEL | confirmed |
| CE-003 | Ceiling | თაბაშირ-მუყაოში დასრულებული LED განათების გადაწყვეტა | finished solution | m² | 80 | GEL | confirmed override |
| CE-004 | Ceiling | ფრანგული გასაჭიმი ჭერი | standard | m² | 60 | GEL | confirmed |
| HT-001 | Heating | პანელური რადიატორი — ოთახის სრული გათბობა | complete room heating | room | 300 | GEL | confirmed |
| HT-002 | Heating | სექციური რადიატორი 60 სმ — თეთრი | 1.5 m²/section | section | 85 | GEL | confirmed |
| HT-003 | Heating | სექციური რადიატორი 60 სმ — ფერადი | 1.5 m²/section | section | 100 | GEL | confirmed |
| HT-004 | Heating | მაღალი სექციური რადიატორი 1.60 მ — თეთრი | 3 m²/section | section | 190 | GEL | confirmed |
| HT-005 | Heating | მაღალი სექციური რადიატორი 1.60 მ — ფერადი | 3 m²/section | section | 235 | GEL | confirmed |
| HT-006 | Heating | იატაკის გათბობა | heated area | m² | 150 | GEL | confirmed |
| HT-007 | Heating | საშრობი | standard | piece | 180 | GEL | confirmed |
| HT-008 | Heating | საშრობი | decorative | piece | 400 | GEL | confirmed |
| WL-001 | Walls | კედლის მომზადება და შეღებვა | სრული სამუშაო | m² | 72 | GEL | confirmed |
| WL-002 | Walls | შპალერი | standard | m² | 150 | GEL | confirmed |
| WL-003 | Walls | კედლის თაბაშირ-მუყაო | standard | m² | 47 | GEL | confirmed |
| WL-004 | Walls | კედლის კერამიკული ფილა | wall | m² | 130 | GEL | confirmed |
| WL-005 | Walls | კედლის კერამოგრანიტი | wall | m² | 180 | GEL | confirmed |
| WT-001 | Wet zone | ჰიდროიზოლაცია | standard | m² | 80 | GEL | confirmed |
| DC-001 | Decor | მოლდინგი | standard | linear meter | 20 | GEL | confirmed |
| DC-002 | Decor | აკუპანელი | standard | m² | 20 | GEL | confirmed |
| PL-001 | Skirting | ჩვეულებრივი პლინტუსი | standard | linear meter | 15 | GEL | confirmed |
| PL-002 | Skirting | ფარული / ჩასაშენებელი პლინტუსი | standard | linear meter | 40 | GEL | confirmed |
| DR-001 | Doors | ჩვეულებრივი შიდა კარი | სრული კომპლექტი | piece | 800 | GEL | confirmed |
| DR-002 | Doors | ფარული კარი | სრული კომპლექტი | piece | 1,400 | GEL | confirmed |
| DR-003 | Doors / Partitions | მინის მოძრავი ტიხარი | standard | linear meter | 400 | GEL | confirmed |
| PLB-001 | Plumbing | უნიტაზი | ჩვეულებრივი | piece | 850 | GEL | confirmed |
| PLB-002 | Plumbing | უნიტაზი | ჩასაშენებელი | piece | 1,400 | GEL | confirmed |
| PLB-003 | Plumbing | ხელსაბანი | standard | piece | 300 | GEL | confirmed |
| PLB-015 | Plumbing | ხელსაბანი | built-in | piece | 550 | GEL | confirmed |
| PLB-004 | Plumbing | შხაპის სისტემა / შემრევი | ჩვეულებრივი | piece | 800 | GEL | confirmed |
| PLB-005 | Plumbing | შხაპის სისტემა / შემრევი | ჩასაშენებელი | piece | 1,350 | GEL | confirmed |
| PLB-006 | Plumbing | სარეცხი მანქანის სანტექნიკური წერტილი | point only | point | 200 | GEL | confirmed |
| PLB-007 | Plumbing | ჭურჭლის სარეცხი მანქანის წერტილი | point only | point | 150 | GEL | confirmed |
| PLB-008 | Plumbing | სამზარეულოს ნიჟარის წერტილი | point only | point | 200 | GEL | confirmed |
| PLB-009 | Plumbing | ჰიგიენური დუში | standard | piece | 300 | GEL | confirmed |
| PLB-010 | Plumbing | ჰიგიენური დუში | concealed | piece | 500 | GEL | confirmed |
| PLB-011 | Plumbing | ბოილერის მოწყობა და მონტაჟი | boiler excluded | piece | 800 | GEL | confirmed |
| PLB-012 | Plumbing | სამზარეულოს ნიჟარის სრული კომპლექტი სტანდარტული შემრევით | complete sink set with standard mixer | piece | 650 | GEL | confirmed override |
| PLB-013 | Plumbing | ვანის სანტექნიკური წერტილი და მონტაჟისთვის მომზადება | bathtub excluded | point | 150 | GEL | confirmed |
| PLB-014 | Plumbing | ვანის საბოლოო მონტაჟი | customer-supplied bathtub | piece | 100 | GEL | confirmed |
| EL-001 | Electrical | როზეტი | სრული წერტილი | point | 65 | GEL | confirmed |
| EL-002 | Electrical | ჩამრთველი | სრული წერტილი | point | 65 | GEL | confirmed |
| EL-003 | Electrical | განათების წერტილი | სრული წერტილი | point | 100 | GEL | confirmed |
| EL-004 | Electrical | ოთახი ცალკე ავტომატზე | თითო ოთახი | room | 100 | GEL | confirmed |
| EL-005 | Electrical | ძველი საშუალო ელექტრო ფარის package | — | — | — | — | removed/deprecated |
| EL-006 | Electrical | ელექტრო ფარის აწყობის ხელობა | labor only | piece | 200 | GEL | confirmed exception |
| EL-007 | Electrical | კონდიციონერის წერტილი | სრული წერტილი | point | 800 | GEL | confirmed |
| EL-008 | Electrical | ინტერნეტ / TV წერტილი | სრული წერტილი | point | 60 | GEL | confirmed |
| EL-009 | Electrical | ავტომატი | circuit breaker | piece | 70 | GEL | confirmed |
| EL-010 | Electrical | დამცავი ამომგდები მოწყობილობა | RCD / УЗО | piece | 70 | GEL | confirmed |
| EL-011 | Electrical | ელექტრო ფარის ყუთი | panel enclosure | piece | 60 | GEL | confirmed |
| DM-001 | Demolition | დემონტაჟის სამუშაოები | — | — | — | — | removed/deprecated |

## Confirmed item scopes

### Flooring

`FL-001–FL-004` include the selected main floor covering, standard auxiliary materials, installation, and labor. They exclude `FL-005` and `FL-006`, which are separate lines when required.

`FL-005` and `FL-006` may both apply to the same area. Technological order:

`FL-006 → FL-005 → final floor covering`

### Walls and wet zones

- `WL-002` includes wallpaper, standard wall preparation, auxiliary materials, application, and labor.
- `WL-003` includes profiles, gypsum board, standard fasteners/auxiliaries, installation, and base joint treatment. It excludes final paint and wallpaper. Painted areas use `WL-003 + WL-001`; wallpapered areas use `WL-003 + WL-002`.
- `DC-002` includes the acupanel, standard auxiliary materials, installation, and labor.
- `WT-001` includes waterproofing material, standard auxiliary materials, and labor. It is a separate paid line and is automatically required for relevant wall/floor finishing in a wet zone.
- `FL-003/FL-004` are floor-only. `WL-004/WL-005` are wall-only.
- `DR-002` includes the concealed door, concealed frame, standard hardware, frame installation, standard local frame-to-wall integration, and auxiliary materials. Whole-wall paint/wallpaper and non-standard reconstruction remain separate.
- `DR-003` includes standard glass, a standard sliding mechanism, standard accessories, installation, and labor. Special glass, bespoke hardware, and structural changes are excluded.
- `PL-002` includes the concealed skirting profile, auxiliaries, installation, and standard local wall preparation directly around the profile. Whole-wall finishes and non-standard reconstruction remain separate.

### Heating

- Heating is configured independently for every room. Different Heating Items may be combined in the same room, including underfloor heating plus a radiator. The same Heating Item may not appear twice in one room.
- `HT-001` is a flat `300 GEL` per selected room.
- `HT-002` and `HT-003` cover `1.5 m²` per section. Required sections are always `CEIL(room_area / 1.5)`.
- `HT-004` and `HT-005` cover `3 m²` per section. Required sections are always `CEIL(room_area / 3)`.
- Section counts are system-derived from room area and are never requested as customer input.
- `HT-006` defaults its heated area to the selected room area. The customer may reduce it, subject to `0 < heated_area <= room_area`.
- `HT-007` and `HT-008` are available only when `is_wet_room = true`. They are mutually exclusive variants of one towel-rail selection, but either may be combined with any other allowed Heating Item.
- `HT-007/HT-008` default to quantity `1`; the customer may enter any positive whole-number quantity. Their formulas are `quantity × 180 GEL` and `quantity × 400 GEL` respectively.
- `HT-001–HT-008` include the applicable main heating material, standard auxiliary materials, heating plumbing, installation and labor, standard distribution pipework, main pipes, collector, fittings/connections, and system connection work. Separate collector, main-pipe, or standard distribution Price Items would double-count this scope and must not be created.
- The heating boiler is selected and purchased by the customer and contributes no amount to the calculator. The estimate must explain that the distribution system, collector, pipework, and installation are included while the heating boiler is excluded.

Confirmed customer-facing boiler note:

- KA: `გათბობის ქვაბს დამკვეთი თავად ირჩევს და ყიდულობს. კალკულაციაში გათვალისწინებულია გათბობის სისტემის შესაბამისი მაგისტრალი, კოლექტორი, გაყვანილობა და მონტაჟი.`
- EN: `The heating boiler is selected and purchased separately by the customer. The estimate includes the required heating distribution system, collector, pipework and installation.`

Rule IDs: `HEAT-MULTI-SYSTEM-001`, `HT-006-AREA-OVERRIDE-001`, `ROOM-WET-CLASSIFICATION-001`, `EXC-HT-007-HT-008`, `HT-TOWEL-QUANTITY-001`, `EXC-HEATING-INFRASTRUCTURE-001`, `EXC-HEATING-BOILER-001`.

### Plumbing

- `PLB-001–PLB-005` are complete fixture/system lines including the standard plumbing preparation, materials, and installation needed for that same fixture. Never add a generic point for the same fixture.
- `PLB-006`: water/sewer connection point; washing machine excluded.
- `PLB-007`: plumbing connection point; dishwasher excluded.
- `PLB-008`: water/sewer connection point; kitchen sink excluded.
- `PLB-009/PLB-010`: hygienic-shower system and standard installation included.
- `PLB-004/PLB-005`: shower system plus standard drain/trap solution; bathtub excluded.
- `PLB-011`: standard mounting material and installation labor; boiler excluded and customer-purchased.
- `PLB-012`: kitchen sink, standard-class kitchen mixer/faucet, siphon, standard connectors/auxiliaries, sink and mixer installation, final connection to a prepared point, and standard testing. Premium sink/mixer upgrades, a new plumbing point, and non-standard countertop changes are excluded.
- `PLB-012` is available only in a room whose internal type is `kitchen`. Changing that room to another type removes `PLB-012` and releases its untouched dependency-created `PLB-008`; no other Plumbing Item receives a new room-type restriction from this rule.
- `PLB-013`: standard bathtub water/sewer point and installation preparation. The bathtub, its final physical installation, waterproofing, tiles, and non-standard structural work are excluded. The bathtub is purchased by the customer.
- `PLB-014`: labor for placing, leveling, securing, connecting, and standard final testing of the customer-supplied bathtub against a prepared `PLB-013` point. The bathtub, plumbing-point preparation, waterproofing, tiles, and non-standard structural work are excluded.
- `PLB-015`: built-in washbasin, standard plumbing preparation, standard materials, and installation are included. It is an alternative variant to `PLB-003` for the same physical washbasin; separate quantities are permitted only for separate physical washbasins.

### Electrical

- `EL-001`: standard cable, wiring, outlet mechanism, standard auxiliary material, and installation.
- `EL-002`: same full point principle for a switch.
- `EL-003`: lighting-point wiring and setup; no decorative fixture is implied.
- `EL-004`: separate room-circuit wiring labor; breaker hardware is excluded and represented by `EL-009`.
- `EL-005`: deprecated; never available in a new calculation.
- `EL-006`: panel assembly labor only. Enclosure, breakers, and protection devices are separate.
- `EL-009`: individual circuit breaker.
- `EL-010`: individual RCD/УЗО.
- `EL-011`: standard enclosure, DIN rails, and mounting accessories; assembly labor is excluded.
- Do not create additional Price Items solely for oven, cooktop, washer, dishwasher, boiler, or air conditioner when the need is already represented by confirmed items.

### Ceiling

`CE-003` includes the gypsum-board structure, profiles/auxiliaries, LED cuts/channels/niches, LED strip, profile/diffuser, driver/power supply, electrical cable, installation, connection, and completed work on the selected ceiling area. Its included LED circuit is not also charged as the same `EL-003` work.

`CE-004` includes standard stretch-ceiling material, profiles, installation, and labor.

### Confirmed customer notes

`CE-003`

- KA: `ფასი მოიცავს დასრულებულ LED თაბაშირ-მუყაოს ჭერის გადაწყვეტას შესაბამისი ელექტრო კომპონენტებითა და მონტაჟით.`
- EN: `Price includes the finished gypsum-board LED ceiling solution with the required standard electrical components and installation.`

`PLB-012`

- KA: `ფასი მოიცავს სამზარეულოს ნიჟარას, სტანდარტულ შემრევსა და მათ მონტაჟს. წყლისა და კანალიზაციის ახალი წერტილის მოწყობა საჭიროების შემთხვევაში ცალკე ითვლება.`
- EN: `Price includes the kitchen sink, standard mixer, and their installation. A new water and drainage connection point is calculated separately when required.`

`PLB-013`

- KA: `ვანას თავად დამკვეთი ყიდულობს. აღნიშნული ფასი ითვალისწინებს ვანისთვის საჭირო სტანდარტული სანტექნიკური წერტილის მომზადებას.`
- EN: `The bathtub itself is supplied by the customer. This price covers the standard plumbing-point preparation required for the bathtub.`

`PLB-014`

- KA: `ვანას თავად დამკვეთი ყიდულობს. სანტექნიკური წერტილის მომზადება და ვანის საბოლოო მონტაჟი ცალ-ცალკე ითვლება.`
- EN: `The bathtub itself is supplied by the customer. Plumbing-point preparation and final bathtub installation are calculated separately.`

## Confirmed dependency and double-counting rules

### DEP-DS-001-AR-001

- `AR-001` alone: `project_area × 10 USD`.
- `DS-001`: `project_area × 20 USD` and already includes `AR-001`.
- Selecting `DS-001` suppresses a separate `AR-001` charge.

### DEP-FL-002-FL-005

Trigger: `FL-002` is selected in a room.

1. Display `FL-005` immediately below it.
2. Notice:
   - KA: `ამ ტიპის ლამინატის დაგებისას აუცილებელია თვითსწორებადი იატაკის დასხმა.`
   - EN: `This laminate installation requires a self-leveling floor base.`
3. Default `FL-005 area = FL-002 area` in that room.
4. Manual edit sets `manual_override = true`; later `FL-002` changes no longer overwrite it.
5. Offer `Reset to laminate area / გაათანაბრე ლამინატის ფართობთან`.
6. While `FL-002` exists, `FL-005 area >= FL-002 area` and cannot be zero.
7. Reuse an existing room `FL-005`; never create a duplicate.
8. Removing `FL-002` removes only an untouched dependency-created `FL-005`. A separately added or manually changed `FL-005` remains.
9. `FL-005` is always a separate charged line; it is not included in `FL-002`.

### DEP-WET-AREA-WT-001

Relevant wet-zone wall/floor finishing automatically requires `WT-001`, shown and calculated as a separate line. Quantity-prefill mechanics may be defined in implementation, but the customer must see and be able to review the area.

### DEP-EL-006-EL-011

Selecting a new electrical-panel assembly (`EL-006`) requires the panel enclosure (`EL-011`). Default is one main panel, while the data model permits quantities greater than one.

Panel total:

`(EL-006 qty × 200) + (EL-011 qty × 60) + (EL-009 qty × 70) + (EL-010 qty × 70)`

`EL-004` represents circuit wiring labor; its required breaker hardware is charged once through `EL-009`, never inside both lines.

### DEP-PLB-012-PLB-008

`PLB-012` requires `PLB-008` when the kitchen does not already have the corresponding water/drainage point. Reuse an existing point and never create a duplicate.

`PLB-012` is selectable only for `room.type = kitchen` (`ROOM-PLB-012-KITCHEN-ONLY`).

The standard kitchen mixer is already included in `PLB-012` and must never be charged again (`EXC-PLB-012-STANDARD-MIXER`). A future premium mixer must be modeled only as an upgrade/difference rule, not a second full standard-mixer charge.

### DEP-PLB-014-PLB-013

`PLB-014` requires a suitable `PLB-013` bathtub plumbing point when one does not already exist. Reuse an existing point and never create a duplicate. `PLB-013` prices preparation; `PLB-014` prices final physical installation, so neither includes the other.

### Ceiling surface allocation

- `CE-001`, `CE-002`, `CE-003`, and `CE-004` may coexist when assigned to different portions of one room ceiling.
- `CE-001 + CE-002 + CE-003 + CE-004` selected areas must not exceed the room ceiling area.
- The client blocks leaving the Ceilings step when the allocation is invalid, and the estimate API independently rejects the same invalid allocation.
- Do not add `EL-003` for the LED solution included in `CE-003`. Other independent chandeliers, spotlights, or lighting points may still use `EL-003`.

Rule IDs: `EXC-CEILING-AREA-001`, `EXC-CEILING-AREA-CE004`, `EXC-CE-003-EL-003`.

### Wall finishing dependencies

- Painted gypsum-board wall: `WL-003 + WL-001` (`DEP-WL-003-WL-001`).
- Wallpapered gypsum-board wall: `WL-003 + WL-002` (`DEP-WL-003-WL-002`).
- Never create a generic extra wall-preparation line for the local integration already included in `DR-002` or `PL-002`.

### Plumbing double-counting prevention

Do not add a generic plumbing point for a fixture already represented by `PLB-001–PLB-005`. Point-only items and their excluded physical appliances remain distinct.

### Removed items and functions

- `EL-005` was an obsolete approximate panel-package allowance and is removed (`OVR-EL-005-REMOVE`).
- `DM-001` and all automated demolition pricing are removed from calculator v1 (`OVR-DM-001-REMOVE`).
- VAT controls and calculations are removed from calculator v1 (`OVR-VAT-REMOVE`).

## Currency and price snapshots

### USD conversion

- Show the original USD amount and its GEL equivalent.
- Use the current official exchange rate; implementation should use the official National Bank of Georgia rate unless the owner explicitly overrides the source.
- Store original currency/amount, rate, converted GEL amount, and rate timestamp in the estimate snapshot.
- Old estimates never change when the rate changes.

### Estimate snapshot

Every estimate stores at least:

- Calculation ID and timestamp.
- Price List version.
- Exact Price Item, scope, and price snapshots.
- Exchange rate and timestamp.
- Rooms, selections, quantities, dependencies, overrides, and `needs_review` answers.

Later Price List changes never alter an existing estimate.

## Result and handoff

### Customer result

- Title:
  - KA: `რემონტის წინასწარი ხარჯთაღრიცხვა`
  - EN: `Preliminary Renovation Estimate`
- Show one calculated total plus detailed room/category breakdown after USD conversion.
- Do not add an artificial ±10% or uncertainty multiplier.
- The estimate is preliminary; the contractual price may change after final project and site assessment.
- Customers see the result without name, phone, registration, or account.
- Support PDF export, shareable link, and WhatsApp sharing.

### WhatsApp handoff

Send the complete project request, including project information, area, city, rooms, items, quantities, unit prices, line totals, subtotals, total, unresolved answers, architecture/design selections, and relevant notes.

Name and phone are collected only if the customer asks for consultation/contact; they are not required to view the estimate.

## Baseline validation

- Reject negative areas/quantities and invalid numeric input.
- Reject unknown Price IDs.
- Do not use an inactive Price Item in a new calculation.
- Warn on meaningful project-area/room-area mismatch; never silently change data.
- Keep room-level lines so the same Price ID may appear independently in multiple rooms.
- Do not display zero-quantity result lines.
- Preserve inaccessible/inactive items only through immutable snapshots in old estimates.

## Minimum data model

### Price Item

- `id`
- `category`
- localized `name`, `variant`, `description`, `customer_note`
- `unit`, `unit_price`, `currency`
- `active`, `calculation_type`, `sort_order`
- `included_scope`, `excluded_scope`
- `dependencies`
- `effective_from`, Price List version
- flags for `main_material_included`, `labor_included`, and exception behavior where useful

### Calculation line

- Estimate ID and room ID/label.
- Price Item ID and immutable Price Item/version snapshot.
- Quantity, unit, unit price, currency, and line total.
- Original and converted currency values where applicable.
- Selection source: manual, automatic, or dependency-generated.
- Manual-override state, warnings, and review status.

## Business-critical readiness

No business-critical TBD remains in the confirmed calculator-v1 scope. Future premium upgrades and services outside the catalogue remain manual-review or future-version work; they are not missing prices inside the confirmed standard package.

## Engineering decisions that do not need owner input

- Pure calculation engine separated from UI and persistence.
- Schema-validated, versioned Price List outside UI components.
- Stable IDs, dynamic room state, bilingual content, and dependency engine.
- Decimal-safe money operations, snapshotting, responsive/accessibility implementation, caching/API organization, and test structure.
- Draft persistence and recovery.
- Transparent, manually overridable geometry assistance.
- PDF/link generation and server-side validation architecture.
- Admin implementation details, provided confirmed business data remains editable and versioned.
- Initial-property-state UX. Because automated demolition was explicitly removed, old/partially renovated objects will show demolition as excluded and `needs_review/manual quote`; no demolition price will be invented.

## Known conflicts and overrides

1. **Catalogue status:** there are 58 active confirmed priced IDs and two deprecated historical IDs (`EL-005`, `DM-001`); earlier counts/statuses of 24, 40, 45+2, 46+2, 47+2, 53+2, and 57+2 are superseded.
2. **CE-003:** `45 GEL/point` is invalid; current rule is `80 GEL/m²` for a finished gypsum-board LED solution.
3. **Architecture/design:** both are optional per m²; `DS-001` includes `AR-001`.
4. **Wall tile:** `FL-003/FL-004` stay floor-only; `WL-004/WL-005` are the wall IDs.
5. **Auxiliary materials:** the latest update resolves the conflict: standard auxiliary materials are included by default.
6. **EL-006:** explicit exception to full-price philosophy; it is labor only.
7. **EL-005:** removed; panel pricing is component-based through `EL-006`, `EL-009`, `EL-010`, and `EL-011`.
8. **DM-001:** removed; calculator v1 does not automatically price demolition.
9. **VAT:** removed from calculator v1.
10. **PLB-012:** 500 GEL is superseded; current price is 650 GEL and includes a standard kitchen mixer.
11. **Bathtub:** `PLB-013` remains plumbing preparation; `PLB-014 = 100 GEL/piece` is final installation labor.
12. **Old March calculator:** remains historical and superseded for the new renovation calculator.
13. **Wizard stages:** the earlier proposed eight-step flow is superseded by the confirmed nine-step flow with a dedicated Heating stage after Ceilings.
14. **Heating infrastructure:** `HT-001–HT-008` include standard collector, main pipes, distribution, and installation; separate infrastructure lines are forbidden double-counting. The customer-purchased heating boiler remains excluded.
15. **Wet-room logic:** towel rails depend on the persisted `is_wet_room` classification, not a bathroom type string.
16. **Towel-rail variants:** standard and decorative towel rails are mutually exclusive with each other, accept a positive whole-number quantity, and remain compatible with other Heating Items.
17. **Room area and skirting:** room area is inline on every compact card; `PL-001/PL-002` use exact perimeter or the confirmed square-room estimate until manually overridden.
18. **Ceilings:** `CE-004 = 60 GEL/m²` is active, and all four ceiling items share one bounded room-ceiling allocation instead of deleting one another.
19. **Kitchen sink package:** `PLB-012` is restricted only to kitchen rooms.

## Implementation readiness

The product architecture, nine-step wizard UX, compact room manager, stable room display-name behavior, 58 active priced items, Heating calculations, bilingual behavior, turnkey scope, currency snapshots, result access, dependencies, and double-counting rules are sufficiently defined for implementation. The confirmed standard-package and Heating scopes have no remaining business blocker.

The consolidated 2026-08-16 design was approved before implementation.

## Change log

- **2026-08-12:** Initial consolidation of Confirmed Specification v1/v2, 40 Price IDs, hero requirement, and open gaps.
- **2026-08-12:** Merged Confirmed Business Decisions Update: 45 priced IDs, two reserved IDs, AR/DS rules, official FX snapshots, wall IDs, finalized FL dependency, wet-zone dependency, CE-003 override, plumbing/electrical scope, turnkey inclusions, VAT framework, cities, bilingual hero/wizard, results, sharing, and reduced blocker list.
- **2026-08-13:** Merged Final Business Decisions Update: activated `EL-011`, `PLB-012`, and `PLB-013`; removed `EL-005`, `DM-001`, and VAT; finalized component-based panel pricing, LED ceiling exclusions, wall/hidden-work scope, and all A–H decisions. Final audit isolated two catalogue-completeness questions: physical bathtub installation and kitchen faucet/mixer.
- **2026-08-13:** Merged Final Turnkey Scope Clarification: added `PLB-014 = 100 GEL`, changed `PLB-012` from 500 to 650 GEL with a standard mixer included, finalized both dependencies, and closed all business-critical TBDs for calculator v1.
- **2026-08-14:** Merged Heating Module + Room UX Correction and Final Heating Business Clarification: added `HT-001–HT-006`, room-derived `CEIL()` section calculations, multi-system room selection, editable bounded underfloor-heating area, included central distribution infrastructure, customer-purchased boiler exclusion, compact room creation, stable localized display names, rename persistence, and guarded room deletion.
- **2026-08-15:** Merged Testing Feedback Update #2 and Wet Room & Wall Area Clarification: added independent wet-room classification, WC, mutually exclusive standard/decorative towel rails with integer quantities, one main Wall Area helper, built-in washbasin `PLB-015`, and sliding glass partition `DR-003`.
- **2026-08-16:** Merged Testing Feedback Update #3: placed room area directly on compact room cards, confirmed the automatic/manual skirting estimate, added `CE-004`, replaced obsolete ceiling deletion with total-area allocation, and restricted `PLB-012` to kitchens.
