import nbgFixture from "./fixtures/nbg-usd.json";
import { describe, expect, it } from "vitest";

import { NBG_CURRENCY_URL, parseNbgUsdRate } from "../../lib/calculator/exchange-rate";

describe("official NBG exchange-rate parser", () => {
  it("extracts a validated USD/GEL snapshot", () => {
    expect(parseNbgUsdRate(nbgFixture, "2026-08-13T10:00:00.000Z")).toEqual({
      gelPerUsd: "2.6281",
      source: "National Bank of Georgia",
      sourceUrl: NBG_CURRENCY_URL,
      retrievedAt: "2026-08-13T10:00:00.000Z",
      validFor: "2026-08-13",
    });
  });

  it.each([
    [],
    [{ currencies: [] }],
    [{ currencies: [{ code: "USD", quantity: 0, rateFormated: "2.6281" }] }],
    [{ currencies: [{ code: "USD", quantity: 1, rateFormated: "bad" }] }],
  ])("rejects missing or malformed official data", (payload) => {
    expect(() => parseNbgUsdRate(payload, "2026-08-13T10:00:00.000Z")).toThrow("invalid_nbg_rate");
  });
});
