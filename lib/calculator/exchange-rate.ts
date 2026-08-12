import type { ExchangeRateSnapshot } from "./calculate";
import { parseGelPerUsd } from "./money";

export const NBG_CURRENCY_URL = "https://nbg.gov.ge/gw/api/ct/monetarypolicy/currencies/en/json/";

interface NbgCurrency {
  code?: unknown;
  quantity?: unknown;
  rateFormated?: unknown;
  validFromDate?: unknown;
}

interface NbgRateEnvelope {
  date?: unknown;
  currencies?: unknown;
}

function invalidRate(): never {
  throw new RangeError("invalid_nbg_rate");
}

function datePart(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const match = /^\d{4}-\d{2}-\d{2}/.exec(value);
  return match?.[0];
}

export function parseNbgUsdRate(payload: unknown, retrievedAt = new Date().toISOString()): ExchangeRateSnapshot {
  if (!Array.isArray(payload) || payload.length === 0) invalidRate();
  const envelope = payload[0] as NbgRateEnvelope;
  if (!envelope || typeof envelope !== "object" || !Array.isArray(envelope.currencies)) invalidRate();

  const usd = (envelope.currencies as NbgCurrency[]).find((currency) => currency?.code === "USD");
  if (!usd || usd.quantity !== 1 || typeof usd.rateFormated !== "string") invalidRate();

  try {
    parseGelPerUsd(usd.rateFormated);
  } catch {
    invalidRate();
  }

  const validFor = datePart(usd.validFromDate) ?? datePart(envelope.date);
  if (!validFor || Number.isNaN(Date.parse(retrievedAt))) invalidRate();

  return {
    gelPerUsd: usd.rateFormated,
    source: "National Bank of Georgia",
    sourceUrl: NBG_CURRENCY_URL,
    retrievedAt,
    validFor,
  };
}

export async function fetchOfficialUsdRate(fetchImplementation: typeof fetch = fetch): Promise<ExchangeRateSnapshot> {
  const response = await fetchImplementation(NBG_CURRENCY_URL, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error("official_exchange_rate_unavailable");
  return parseNbgUsdRate(await response.json());
}
