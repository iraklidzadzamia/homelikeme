import nbgFixture from "./fixtures/nbg-usd.json";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "../../app/api/exchange-rate/route";
import { NBG_CURRENCY_URL } from "../../lib/calculator/exchange-rate";

afterEach(() => vi.unstubAllGlobals());

describe("exchange-rate API route", () => {
  it("returns only validated official data with bounded caching", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(nbgFixture), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET();
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(NBG_CURRENCY_URL, expect.objectContaining({ headers: { accept: "application/json" } }));
    expect(response.headers.get("cache-control")).toBe("public, s-maxage=3600, stale-while-revalidate=21600");
    expect(await response.json()).toMatchObject({ gelPerUsd: "2.6281", source: "National Bank of Georgia" });
  });

  it("returns 503 instead of inventing a rate", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "official_exchange_rate_unavailable" });
  });
});
