import type { CalculatorLocale } from "./types";

export const QUANTITY_SCALE = 1_000;
const RATE_SCALE = 10_000;

function parseScaledDecimal(value: string, decimalPlaces: number, label: string): number {
  const normalized = value.trim().replace(",", ".");
  const pattern = new RegExp(`^\\d+(?:\\.\\d{1,${decimalPlaces}})?$`);

  if (!pattern.test(normalized)) {
    throw new RangeError(`invalid_${label}`);
  }

  const [whole, fraction = ""] = normalized.split(".");
  const scale = 10 ** decimalPlaces;
  const result = BigInt(whole) * BigInt(scale) + BigInt(fraction.padEnd(decimalPlaces, "0"));

  if (result > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError(`${label}_too_large`);
  }

  return Number(result);
}

function roundHalfUp(numerator: bigint, denominator: bigint): number {
  const result = (numerator + denominator / BigInt(2)) / denominator;
  if (result > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError("money_too_large");
  return Number(result);
}

function assertUnitPrice(value: number, currency: "gel" | "usd"): void {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError(`invalid_${currency}_unit_price`);
}

export function parseQuantity(value: string): number {
  return parseScaledDecimal(value, 3, "quantity");
}

export function parseGelPerUsd(value: string): number {
  const rate = parseScaledDecimal(value, 4, "exchange_rate");
  if (rate === 0) throw new RangeError("invalid_exchange_rate");
  return rate;
}

export function calculateGelLine({ unitPriceGel, quantity }: { unitPriceGel: number; quantity: string }): number {
  assertUnitPrice(unitPriceGel, "gel");
  const scaledQuantity = parseQuantity(quantity);
  return roundHalfUp(BigInt(unitPriceGel * 100) * BigInt(scaledQuantity), BigInt(QUANTITY_SCALE));
}

export function calculateUsdLineCents({ unitPriceUsd, quantity }: { unitPriceUsd: number; quantity: string }): number {
  assertUnitPrice(unitPriceUsd, "usd");
  const scaledQuantity = parseQuantity(quantity);
  return roundHalfUp(BigInt(unitPriceUsd * 100) * BigInt(scaledQuantity), BigInt(QUANTITY_SCALE));
}

export function convertUsdLine({
  unitPriceUsd,
  quantity,
  gelPerUsd,
}: {
  unitPriceUsd: number;
  quantity: string;
  gelPerUsd: string;
}): number {
  assertUnitPrice(unitPriceUsd, "usd");
  const scaledQuantity = parseQuantity(quantity);
  const scaledRate = parseGelPerUsd(gelPerUsd);
  const denominator = BigInt(QUANTITY_SCALE * (RATE_SCALE / 100));
  return roundHalfUp(BigInt(unitPriceUsd) * BigInt(scaledQuantity) * BigInt(scaledRate), denominator);
}

export function formatGel(tetri: number, locale: CalculatorLocale): string {
  if (!Number.isSafeInteger(tetri)) throw new RangeError("invalid_tetri");
  const decimals = Math.abs(tetri) % 100 === 0 ? 0 : 2;
  const fixed = (tetri / 100).toFixed(decimals);
  const [integer, fraction] = fixed.split(".");
  const separator = locale === "en" ? "," : " ";
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  const amount = fraction ? `${grouped}.${fraction}` : grouped;

  return locale === "en" ? `GEL ${amount}` : `${amount} ₾`;
}
