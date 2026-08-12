import nbgFixture from "./fixtures/nbg-usd.json";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("USD service conversion in the calculator", () => {
  it("requests the official rate only after a USD service is selected", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        gelPerUsd: "2.6281",
        source: "National Bank of Georgia",
        sourceUrl: "https://nbg.gov.ge/",
        retrievedAt: "2026-08-13T10:00:00.000Z",
        validFor: "2026-08-13",
      }), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);

    expect(fetchMock).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Total area"), "100");
    await user.click(screen.getByRole("checkbox", { name: /Interior design and renders/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/exchange-rate"));
    await waitFor(() => expect(screen.getAllByText("GEL 5,256.20").length).toBeGreaterThan(0));
    expect(screen.getByText(/2.6281 GEL/)).toBeTruthy();
    expect(nbgFixture[0].currencies[1].code).toBe("USD");
  });

  it("shows an error and no guessed conversion when the official rate fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 503 })));
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);
    await user.type(screen.getByLabelText("Total area"), "100");
    await user.click(screen.getByRole("checkbox", { name: /Architecture/ }));

    expect(await screen.findByText(/official exchange rate is unavailable/i)).toBeTruthy();
    expect(screen.getAllByText("GEL 0").length).toBeGreaterThan(0);
  });
});
