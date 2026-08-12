# Renovation calculator browser verification

Verified locally on 2026-08-13 at `http://localhost:3001` with the Vinext development worker and local D1.

## Desktop flow

- Opened the Georgian home page and confirmed the compact hero calculator exposes area, city, condition, and a clear start action.
- Entered `80 m²`, Batumi, and an old-renovation condition. The calculator opened with all three values preserved and then removed the one-time query string from the address.
- Selected interior design. The UI fetched the official NBG rate only at that point and displayed `1 USD = 2.6181 GEL`, valid for `2026-08-13`, with no console errors.
- Added a living room and bathroom whose floor areas total the project area. No mismatch warning was shown.
- Selected 72 m² Herringbone laminate. `FL-005` appeared automatically with 72 m² and as a separate priced line.
- Selected 8 m² bathroom floor tile and 25 m² bathroom wall tile. `WT-001` appeared automatically with the combined 33 m².
- Marked one wall decision as “advise me”; the running summary showed one unresolved item.
- Selected the finished LED ceiling solution, bathroom fixtures, 12 sockets, panel assembly, and four doors. Panel enclosure was added automatically.
- Final estimate displayed `33,978.96 GEL`, grouped room/category totals, exact line calculations, NBG metadata, the demolition manual-quote item, the unresolved wall decision, and the preliminary-price disclaimer.
- WhatsApp contained the same project facts, lines, total, unresolved items, rate metadata, and company number.

## Persistence and public link

- Verified the UTC/Tbilisi day boundary defect and corrected it. The result now displays `2026-08-13` in Georgia time.
- Verified the hero-query refresh defect and corrected it. Hero values are applied once; refresh thereafter restores the saved local draft instead of resetting it.
- Created a durable link through the local D1 worker: `/estimate/est_1f1b684c1cae47ada1f9254d2524ea1e`.
- Opened that route and confirmed the immutable stored estimate renders, its Georgian/English language link preserves the estimate ID, and no contact details are present.

## Mobile flow

- Tested the result at a `390 × 844` viewport.
- Confirmed document width and viewport width are both 390 px, so there is no horizontal overflow.
- Confirmed the desktop summary is hidden, the sticky mobile total is visible, and final content has bottom clearance for it.
- Confirmed Georgian display text renders correctly and actions remain available.

## Print/PDF

- Confirmed the print action is present and uses the same immutable snapshot formatter as the screen and WhatsApp output.
- Confirmed automated print-style coverage hides navigation and interactive controls and retains the brand, result, lines, unresolved items, exchange-rate metadata, and disclaimer. The operating-system print dialog was not invoked during automated browser verification.

## Console

- No browser console errors were recorded during the verified hero, rate, wizard, result, share, public-route, or mobile flows.
