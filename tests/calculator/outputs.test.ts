import { describe, expect, it } from "vitest";

import {
  COMPANY_WHATSAPP_NUMBER,
  createWhatsAppUrl,
  formatEstimateDocument,
  formatEstimateDate,
  formatWhatsAppMessage,
} from "../../lib/calculator/outputs";
import { createEstimateSnapshot } from "../../lib/calculator/snapshot";

const snapshot = createEstimateSnapshot({
  calculationId: "calc_output",
  createdAt: "2026-08-13T10:00:00.000Z",
  locale: "en",
  project: { area: "60", city: "batumi", condition: "old" },
  rooms: [{ id: "bedroom", name: "Bedroom", type: "bedroom", floorArea: "15", wallArea: "35", ceilingArea: "15", perimeter: "16" }],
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
      "Needs clarification",
      "1 USD = 2.6281 GEL",
      "2026-08-13",
    ]) {
      expect(document).toContain(expected);
      expect(whatsapp).toContain(expected);
    }
    expect(whatsapp).toContain("https://example.com/en/calculator/r/calc_output");
  });

  it("encodes the message for the configured company WhatsApp number", () => {
    const message = formatWhatsAppMessage(snapshot, "en");
    const url = createWhatsAppUrl(message);
    expect(COMPANY_WHATSAPP_NUMBER).toBe("995568100801");
    expect(url).toBe(`https://wa.me/${COMPANY_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`);
  });
});
