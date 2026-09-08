import { describe, expect, it } from "vitest";

import {
  ACTIVE_CATALOG,
  CATALOG,
  CATALOG_VERSION,
  getCatalogItem,
  getSelectableCatalog,
} from "../../lib/calculator/catalog";
import { CONFIRMED_ACTIVE_PRICES, DEPRECATED_IDS } from "./fixtures/confirmed-prices";

describe("confirmed renovation catalogue", () => {
  it("contains exactly the 63 active confirmed prices", () => {
    expect(ACTIVE_CATALOG).toHaveLength(63);
    expect(CATALOG_VERSION).toBe("2026-08-26.v5");

    for (const [id, [unit, price, currency]] of Object.entries(CONFIRMED_ACTIVE_PRICES)) {
      expect(getCatalogItem(id)).toMatchObject({ id, unit, price, currency, status: "active" });
    }
  });

  it("keeps only the two historical IDs inactive", () => {
    expect(CATALOG.filter((item) => item.status === "deprecated").map((item) => item.id).sort()).toEqual(
      [...DEPRECATED_IDS].sort(),
    );

    expect(getSelectableCatalog().some((item) => DEPRECATED_IDS.includes(item.id as never))).toBe(false);
  });

  it("has unique IDs and complete bilingual customer copy", () => {
    expect(new Set(CATALOG.map((item) => item.id)).size).toBe(CATALOG.length);

    for (const item of ACTIVE_CATALOG) {
      expect(item.label.ka.trim()).not.toBe("");
      expect(item.label.en.trim()).not.toBe("");
      expect(item.variant.ka.trim()).not.toBe("");
      expect(item.variant.en.trim()).not.toBe("");
      expect(item.price).toBeGreaterThan(0);
    }
  });

  it("preserves the three latest price overrides", () => {
    expect(getCatalogItem("CE-003")?.price).toBe(80);
    expect(getCatalogItem("CE-004")).toMatchObject({ unit: "m2", price: 60, currency: "GEL" });
    expect(getCatalogItem("PLB-012")?.price).toBe(650);
    expect(getCatalogItem("PLB-014")?.price).toBe(100);
  });

  it("stores the confirmed sectional radiator coverage", () => {
    expect(getCatalogItem("HT-002")).toMatchObject({ coverageM2PerSection: "1.5" });
    expect(getCatalogItem("HT-003")).toMatchObject({ coverageM2PerSection: "1.5" });
    expect(getCatalogItem("HT-004")).toMatchObject({ coverageM2PerSection: "3" });
    expect(getCatalogItem("HT-005")).toMatchObject({ coverageM2PerSection: "3" });
    expect(getSelectableCatalog("heating")).toHaveLength(8);
  });

  it("stores the confirmed feedback-update prices and units", () => {
    expect(getCatalogItem("HT-007")).toMatchObject({ unit: "piece", price: 180, currency: "GEL" });
    expect(getCatalogItem("HT-008")).toMatchObject({ unit: "piece", price: 400, currency: "GEL" });
    expect(getCatalogItem("PLB-015")).toMatchObject({ unit: "piece", price: 550, currency: "GEL" });
    expect(getCatalogItem("DR-003")).toMatchObject({ unit: "linear_m", price: 400, currency: "GEL" });
    expect(getCatalogItem("DR-004")).toMatchObject({ unit: "segment", price: 100, currency: "GEL" });
    expect(getCatalogItem("DR-005")).toMatchObject({ unit: "segment", price: 275, currency: "GEL" });
    expect(getCatalogItem("CE-005")).toMatchObject({ unit: "m2", price: 10, currency: "GEL" });
    expect(getCatalogItem("EL-010")).toMatchObject({ unit: "piece", price: 75, currency: "GEL" });
    expect(getCatalogItem("EL-012")).toMatchObject({ unit: "piece", price: 230, currency: "GEL" });
    expect(getCatalogItem("EL-013")).toMatchObject({ unit: "piece", price: 75, currency: "GEL" });
  });

  it("stores the confirmed electrical protection names and customer notes", () => {
    expect(getCatalogItem("EL-010")).toMatchObject({
      label: {
        ka: "დიფერენციალური რელე (RCCB)",
        en: "Residual Current Circuit Breaker (RCCB)",
      },
      customerNote: {
        ka: "ავტომატის მსგავსი დამცავი მოწყობილობაა, რომელიც დენის გაჟონვის შემთხვევაში უსაფრთხოების მიზნით თიშავს ელექტროენერგიას.",
        en: "A protective device similar to a circuit breaker that disconnects the electricity for safety if electrical leakage is detected.",
      },
    });
    expect(getCatalogItem("EL-013")?.customerNote).toEqual({
      ka: "არასტაბილური დენის დროს ტექნიკის დასაცავად.",
      en: "Helps protect electrical appliances when the supply voltage is unstable or unsafe.",
      ru: "Помогает защитить технику при нестабильном или небезопасном напряжении.",
    });
  });
});
