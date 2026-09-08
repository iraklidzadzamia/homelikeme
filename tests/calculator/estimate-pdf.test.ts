import { mkdir, readFile, writeFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";

import { createEstimatePdf, createEstimatePdfViewModel } from "../../lib/server/estimate-pdf";
import { createEstimateSnapshot } from "../../lib/calculator/snapshot";

const rate = {
  gelPerUsd: "2.6281",
  source: "National Bank of Georgia",
  retrievedAt: "2026-08-26T10:00:00.000Z",
  validFor: "2026-08-26",
};

describe("estimate PDF", () => {
  it.each(["en", "ka", "ru"] as const)("creates a readable %s room-by-room PDF", async (locale) => {
    const snapshot = createEstimateSnapshot({
      calculationId: "pdf_test",
      createdAt: "2026-08-26T10:00:00.000Z",
      locale,
      project: { area: "20", city: "tbilisi", condition: "new" },
      rooms: [{ id: "living", name: "", type: "living", isWetRoom: false, floorArea: "20", wallArea: "60", ceilingArea: "20", perimeter: "18" }],
      selections: [
        { scopeId: "living", itemId: "FL-001", quantity: "20", provenance: "manual", sourceItemIds: [] },
        { scopeId: "living", itemId: "DR-004", quantity: "2", provenance: "manual", sourceItemIds: [] },
      ],
      needsReview: [],
      exchangeRate: rate,
    });
    const georgianFont = await readFile("public/fonts/sanet-georgian.otf");
    const unicodeFont = await readFile("public/fonts/noto-sans-regular.ttf");
    const bytes = await createEstimatePdf({
      snapshot,
      locale,
      customerName: locale === "ka" ? "ნინო" : locale === "ru" ? "Нино" : "Nino",
      propertyAddress: locale === "ka" ? "თბილისი, ვაკე" : locale === "ru" ? "Тбилиси, Ваке" : "Tbilisi, Vake",
      georgianFont,
      unicodeFont,
    });

    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const document = await PDFDocument.load(bytes);
    expect(document.getPageCount()).toBeGreaterThan(0);
    expect(document.getTitle()).toContain("Home Like Me");
    expect(bytes.byteLength).toBeGreaterThan(5_000);
    if (locale === "ru") expect(createEstimatePdfViewModel(snapshot, locale).categoryRows[0]?.label).toBe("Напольные покрытия");
    if (process.env.RENDER_PDF_SAMPLE === locale) {
      await mkdir("output/pdf", { recursive: true });
      await writeFile(`output/pdf/home-like-me-estimate-${locale}.pdf`, bytes);
    }
  });

  it("includes category subtotals, price-list version, and arbitrary customer text", async () => {
    const snapshot = createEstimateSnapshot({
      calculationId: "pdf_unicode",
      createdAt: "2026-08-26T10:00:00.000Z",
      locale: "en",
      project: { area: "20", city: "tbilisi", condition: "new" },
      rooms: [],
      selections: [{ scopeId: "project", itemId: "AR-001", quantity: "20", provenance: "manual", sourceItemIds: [] }],
      needsReview: [],
      exchangeRate: rate,
    });
    const viewModel = createEstimatePdfViewModel(snapshot, "en");
    expect(viewModel.catalogVersion).toBe(snapshot.catalogVersion);
    expect(viewModel.categoryRows).toContainEqual(expect.objectContaining({ label: "Architecture", totalTetri: snapshot.totalTetri }));

    const bytes = await createEstimatePdf({
      snapshot,
      locale: "en",
      customerName: "Ираклий №7 😀",
      propertyAddress: "Тбилиси, проспект №12",
      georgianFont: await readFile("public/fonts/sanet-georgian.otf"),
      unicodeFont: await readFile("public/fonts/noto-sans-regular.ttf"),
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });

  it("keeps a large room-by-room estimate readable across multiple pages", async () => {
    const rooms = Array.from({ length: 25 }, (_, index) => ({
      id: `bedroom-${index + 1}`,
      name: `Bedroom ${index + 1}`,
      type: "bedroom" as const,
      isWetRoom: false,
      floorArea: "20",
      wallArea: "60",
      ceilingArea: "20",
      perimeter: "18",
    }));
    const selections = rooms.flatMap((room) => [
      { scopeId: room.id, itemId: "FL-001", quantity: "20", provenance: "manual" as const, sourceItemIds: [] },
      { scopeId: room.id, itemId: "WL-001", quantity: "60", provenance: "manual" as const, sourceItemIds: [] },
      { scopeId: room.id, itemId: "PL-001", quantity: "18", provenance: "manual" as const, sourceItemIds: [] },
      { scopeId: room.id, itemId: "CE-001", quantity: "20", provenance: "manual" as const, sourceItemIds: [] },
      { scopeId: room.id, itemId: "DR-001", quantity: "1", provenance: "manual" as const, sourceItemIds: [] },
    ]);
    const snapshot = createEstimateSnapshot({
      calculationId: "pdf_long",
      createdAt: "2026-08-26T10:00:00.000Z",
      locale: "en",
      project: { area: "500", city: "tbilisi", condition: "new" },
      rooms,
      selections,
      needsReview: [],
      exchangeRate: rate,
    });
    const bytes = await createEstimatePdf({
      snapshot,
      locale: "en",
      customerName: "Nino",
      propertyAddress: "Tbilisi, Vake",
      georgianFont: await readFile("public/fonts/sanet-georgian.otf"),
      unicodeFont: await readFile("public/fonts/noto-sans-regular.ttf"),
    });
    const document = await PDFDocument.load(bytes);
    expect(document.getPageCount()).toBeGreaterThan(4);
    if (process.env.RENDER_PDF_SAMPLE === "long") {
      await mkdir("output/pdf", { recursive: true });
      await writeFile("output/pdf/home-like-me-estimate-long.pdf", bytes);
    }
  });
});
