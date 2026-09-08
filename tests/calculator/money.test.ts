import { describe, expect, it } from "vitest";

import {
  calculateGelLine,
  calculateUsdLineCents,
  convertUsdLine,
  formatGel,
  parseQuantity,
} from "../../lib/calculator/money";

describe("calculator money", () => {
  it("parses quantities without binary floating-point storage", () => {
    expect(parseQuantity("20")).toEqual(20_000);
    expect(parseQuantity("12.345")).toEqual(12_345);
    expect(parseQuantity("12,5")).toEqual(12_500);
  });

  it("calculates GEL lines in tetri", () => {
    expect(calculateGelLine({ unitPriceGel: 75, quantity: "20" })).toBe(150_000);
    expect(calculateGelLine({ unitPriceGel: 47, quantity: "12.5" })).toBe(58_750);
    expect(calculateGelLine({ unitPriceGel: 25, quantity: "0.001" })).toBe(3);
  });

  it("retains original USD and converts with a four-decimal rate", () => {
    expect(calculateUsdLineCents({ unitPriceUsd: 10, quantity: "20" })).toBe(20_000);
    expect(convertUsdLine({ unitPriceUsd: 10, quantity: "20", gelPerUsd: "2.6281" })).toBe(52_562);
  });

  it("uses deterministic half-up rounding", () => {
    expect(calculateGelLine({ unitPriceGel: 1, quantity: "0.005" })).toBe(1);
    expect(calculateGelLine({ unitPriceGel: 1, quantity: "0.004" })).toBe(0);
  });

  it("formats GEL for Georgian, English, and Russian output", () => {
    expect(formatGel(150_000, "ka")).toContain("1 500");
    expect(formatGel(150_000, "ka")).toContain("₾");
    expect(formatGel(150_000, "en")).toContain("1,500");
    expect(formatGel(150_000, "en")).toContain("GEL");
    expect(formatGel(150_000, "ru")).toContain("1 500");
    expect(formatGel(150_000, "ru")).toContain("₾");
  });
});
