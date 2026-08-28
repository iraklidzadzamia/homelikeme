import { describe, expect, it } from "vitest";

import {
  COMPANY_WHATSAPP_NUMBER,
  createWhatsAppUrl,
  formatEstimateDocument,
  formatEstimateDate,
  getEstimatePerM2,
  formatPdfWhatsAppMessage,
  formatWhatsAppMessage,
} from "../../lib/calculator/outputs";
import { createEstimateSnapshot } from "../../lib/calculator/snapshot";

const snapshot = createEstimateSnapshot({
  calculationId: "calc_output",
  createdAt: "2026-08-13T10:00:00.000Z",
  locale: "en",
  project: { area: "60", city: "batumi", condition: "old" },
  rooms: [{ id: "bedroom", name: "Room 1", type: "bedroom", isWetRoom: false, floorArea: "15", wallArea: "35", ceilingArea: "15", perimeter: "16" }],
  selections: [
    { scopeId: "project", itemId: "AR-001", quantity: "60", provenance: "manual", sourceItemIds: [] },
    { scopeId: "bedroom", itemId: "DR-001", quantity: "2", provenance: "manual", sourceItemIds: [] },
  ],
  needsReview: [{ scopeId: "bedroom", category: "walls", code: "advise_walls" }],
  exchangeRate: {
    gelPerUsd: "2.6281",
    source: "National Bank of Georgia",
    sourceUrl: "https://nbg.gov.ge/",
    retrievedAt: "2026-08-13T10:00:00.000Z",
    validFor: "2026-08-13",
  },
});

const heatingSnapshot = createEstimateSnapshot({
  calculationId: "calc_heating_output",
  createdAt: "2026-08-14T10:00:00.000Z",
  locale: "en",
  project: { area: "46", city: "tbilisi", condition: "new" },
  rooms: [
    { id: "living", name: "", type: "living", isWetRoom: false, floorArea: "25", wallArea: "", ceilingArea: "", perimeter: "" },
    { id: "bedroom", name: "", type: "bedroom", isWetRoom: false, floorArea: "15", wallArea: "", ceilingArea: "", perimeter: "" },
    { id: "bathroom", name: "", type: "bathroom", isWetRoom: true, floorArea: "6", wallArea: "", ceilingArea: "", perimeter: "" },
  ],
  selections: [
    { scopeId: "living", itemId: "HT-002", quantity: "1", provenance: "manual", sourceItemIds: [] },
    { scopeId: "bedroom", itemId: "HT-001", quantity: "1", provenance: "manual", sourceItemIds: [] },
    { scopeId: "bathroom", itemId: "HT-006", quantity: "6", provenance: "manual", sourceItemIds: [] },
  ],
  needsReview: [],
});

const feedbackSnapshot = createEstimateSnapshot({
  calculationId: "calc_feedback_output",
  createdAt: "2026-08-15T10:00:00.000Z",
  locale: "en",
  project: { area: "20", city: "tbilisi", condition: "new" },
  rooms: [
    { id: "wc", name: "", type: "wc", isWetRoom: true, floorArea: "5", wallArea: "", ceilingArea: "", perimeter: "" },
    { id: "living", name: "", type: "living", isWetRoom: false, floorArea: "15", wallArea: "", ceilingArea: "", perimeter: "" },
  ],
  selections: [
    { scopeId: "wc", itemId: "HT-007", quantity: "2", provenance: "manual", sourceItemIds: [] },
    { scopeId: "wc", itemId: "PLB-015", quantity: "1", provenance: "manual", sourceItemIds: [] },
    { scopeId: "living", itemId: "DR-003", quantity: "3.2", provenance: "manual", sourceItemIds: [] },
    { scopeId: "living", itemId: "CE-004", quantity: "8", provenance: "manual", sourceItemIds: [] },
  ],
  needsReview: [],
});

describe("shared estimate outputs", () => {
  it("shows the calculation date in Georgia time across the UTC day boundary", () => {
    expect(formatEstimateDate("2026-08-12T22:30:00.000Z")).toBe("2026-08-13");
  });

  it("keeps print and WhatsApp facts, lines, total, unresolved work, and rate metadata aligned", () => {
    const document = formatEstimateDocument(snapshot, "en");
    const whatsapp = formatWhatsAppMessage(snapshot, "en", "https://example.com/en/calculator/r/calc_output");

    for (const expected of [
      "Area: 60 m²",
      "City: Batumi",
      "Bedroom",
      "Architecture",
      "2 piece × GEL 800 = GEL 1,600",
      "GEL 3,176.86",
      "GEL per m²: GEL 52.95",
      "USD per m²: USD 20.15",
      "Needs clarification",
      "1 USD = 2.6281 GEL",
      "2026-08-13",
    ]) {
      expect(document).toContain(expected);
      expect(whatsapp).toContain(expected);
    }
    expect(whatsapp).toContain("https://example.com/en/calculator/r/calc_output");
  });

  it("uses project area and the frozen exchange-rate snapshot for both per-m² values", () => {
    expect(getEstimatePerM2(snapshot)).toEqual({ gelTetri: 5_295, usdCents: 2_015 });
  });

  it("derives USD per m² directly from the whole total before rounding", () => {
    expect(getEstimatePerM2({
      ...snapshot,
      project: { ...snapshot.project, area: "12.597" },
      totalTetri: 100_000,
    })).toEqual({ gelTetri: 7_938, usdCents: 3_021 });
  });

  it("encodes the message for the configured company WhatsApp number", () => {
    const message = formatWhatsAppMessage(snapshot, "en");
    const url = createWhatsAppUrl(message);
    expect(COMPANY_WHATSAPP_NUMBER).toBe("995568100801");
    expect(url).toBe(`https://wa.me/${COMPANY_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`);
  });

  it("creates a concise PDF handoff message with customer, address, and expiry", () => {
    expect(formatPdfWhatsAppMessage({
      locale: "en",
      customerName: "Nino",
      propertyAddress: "Tbilisi, Vake",
      pdfUrl: "https://example.com/secure.pdf",
      expiresAt: "2026-09-02T10:00:00.000Z",
    })).toContain("Nino\nProperty address: Tbilisi, Vake\nPDF estimate: https://example.com/secure.pdf\nLink valid until: 2026-09-02");
  });

  it("keeps room-derived heating math and the boiler exclusion in every text output", () => {
    const document = formatEstimateDocument(heatingSnapshot, "en");
    const whatsapp = formatWhatsAppMessage(heatingSnapshot, "en");

    for (const expected of [
      "Living room",
      "Bedroom",
      "Bathroom",
      "25 m² room → 17 sections required × GEL 85 = GEL 1,445",
      "1 room × GEL 300 = GEL 300",
      "6 m² × GEL 150 = GEL 900",
      "Heating: GEL 2,645",
      "The heating boiler is selected and purchased separately by the customer.",
    ]) {
      expect(document).toContain(expected);
      expect(whatsapp).toContain(expected);
    }
  });

  it("keeps the new variants, units, prices, and totals in print and WhatsApp output", () => {
    const document = formatEstimateDocument(feedbackSnapshot, "en");
    const whatsapp = formatWhatsAppMessage(feedbackSnapshot, "en");
    for (const expected of [
      "WC / additional wet room — Heated towel rail — Standard: 2 piece × GEL 180 = GEL 360",
      "WC / additional wet room — Washbasin — Built-in: 1 piece × GEL 550 = GEL 550",
      "Living room — Sliding glass partition — Standard: 3.2 lin. m × GEL 400 = GEL 1,280",
      "Living room — Stretch ceiling — Standard: 8 m² × GEL 60 = GEL 480",
      "Grand total: GEL 2,670",
    ]) {
      expect(document).toContain(expected);
      expect(whatsapp).toContain(expected);
    }

    const georgian = formatEstimateDocument(feedbackSnapshot, "ka").replaceAll("\u00a0", " ");
    expect(georgian).toContain("WC / დამატებითი სველი წერტილი — საშრობი — სტანდარტული: 2 ცალი × 180 ₾ = 360 ₾");
    expect(georgian).toContain("მისაღები — მინის მოძრავი ტიხარი — სტანდარტული: 3.2 გრძ. მ × 400 ₾ = 1 280 ₾");
    expect(georgian).toContain("მისაღები — ფრანგული გასაჭიმი ჭერი — სტანდარტული: 8 მ² × 60 ₾ = 480 ₾");
  });
});
