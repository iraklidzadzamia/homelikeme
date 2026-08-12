import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";
import { EstimateResult } from "../../components/calculator/EstimateResult";
import { CALCULATOR_DRAFT_KEY } from "../../lib/calculator/draft";
import { createEstimateSnapshot } from "../../lib/calculator/snapshot";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("calculator failure recovery", () => {
  it("resets an incompatible local draft and tells the customer", async () => {
    localStorage.setItem(CALCULATOR_DRAFT_KEY, JSON.stringify({ schemaVersion: 999, state: {} }));
    render(<CalculatorApp locale="en" />);

    expect((await screen.findByRole("status")).textContent).toContain("draft was reset");
    expect((screen.getByLabelText("Total area") as HTMLInputElement).value).toBe("");
    await waitFor(() => expect(JSON.parse(localStorage.getItem(CALCULATOR_DRAFT_KEY)!).schemaVersion).toBe(1));
  });

  it("lets the customer retry a failed share without losing the estimate", async () => {
    const snapshot = createEstimateSnapshot({
      calculationId: "local-preview",
      createdAt: "2026-08-13T10:00:00.000Z",
      locale: "en",
      project: { area: "20", city: "tbilisi", condition: "new" },
      rooms: [],
      selections: [{ scopeId: "project", itemId: "DR-001", quantity: "1", provenance: "manual", sourceItemIds: [] }],
      needsReview: [],
    });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ error: "estimate_storage_failed" }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ id: "est_0123456789abcdefghijklmnop", url: "https://homelikeme.ge/en/estimate/est_0123456789abcdefghijklmnop" }, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<EstimateResult
      snapshot={snapshot}
      locale="en"
      sharePayload={{ locale: "en", project: snapshot.project, rooms: [], selections: snapshot.selections, needsReview: [], existingPlumbingPoints: {} }}
    />);

    await user.click(screen.getByRole("button", { name: "Share link" }));
    expect(await screen.findByText(/could not be saved/i)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Share link" }));
    expect(await screen.findByText(/Link copied/)).toBeTruthy();
    expect(screen.getByLabelText("Grand total").textContent).toBe("GEL 800");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
