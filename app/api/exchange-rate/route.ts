import { fetchOfficialUsdRate } from "../../../lib/calculator/exchange-rate";

export async function GET(): Promise<Response> {
  try {
    const rate = await fetchOfficialUsdRate();
    return Response.json(rate, {
      headers: { "cache-control": "public, s-maxage=3600, stale-while-revalidate=21600" },
    });
  } catch {
    return Response.json(
      { error: "official_exchange_rate_unavailable" },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
