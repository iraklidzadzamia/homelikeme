import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { EstimateResult } from "../../components/calculator/EstimateResult";
import { createEstimateSnapshot } from "../../lib/calculator/snapshot";

function resultSnapshot() {
  return createEstimateSnapshot({
    calculationId: "calc_result",
    createdAt: "2026-08-13T10:00:00.000Z",
    locale: "en",
    project: { area: "100", city: "tbilisi", condition: "partially_renovated" },
    rooms: [{ id: "living", name: "Living room", type: "living", isWetRoom: false, floorArea: "20", wallArea: "45", ceilingArea: "20", perimeter: "18" }],
    selections: [
      { scopeId: "project", itemId: "DS-001", quantity: "100", provenance: "manual", sourceItemIds: [] },
      { scopeId: "living", itemId: "FL-001", quantity: "20", provenance: "manual", sourceItemIds: [] },
    ],
    needsReview: [{ scopeId: "living", category: "walls", code: "advise_walls" }],
    exchangeRate: {
      gelPerUsd: "2.6281",
      source: "National Bank of Georgia",
      sourceUrl: "https://nbg.gov.ge/",
      retrievedAt: "2026-08-13T10:00:00.000Z",
      validFor: "2026-08-13",
    },
  });
}

function heatingResultSnapshot() {
  return createEstimateSnapshot({
    calculationId: "calc_heating_result",
    createdAt: "2026-08-14T10:00:00.000Z",
    locale: "en",
    project: { area: "25", city: "tbilisi", condition: "new" },
    rooms: [{ id: "wc", name: "", type: "wc", isWetRoom: true, floorArea: "5", wallArea: "", ceilingArea: "", perimeter: "" }],
    selections: [{ scopeId: "wc", itemId: "HT-008", quantity: "2", provenance: "manual", sourceItemIds: [] }],
    needsReview: [],
  });
}

describe("estimate result", () => {
  it("renders the approved total, grouped breakdowns, exact lines, rate, unresolved work, and disclaimer", () => {
    render(<EstimateResult snapshot={resultSnapshot()} locale="en" />);

    expect(screen.getByRole("heading", { name: "Preliminary Renovation Estimate" })).toBeTruthy();
    expect(screen.getByLabelText("Grand total").textContent).toBe("GEL 6,756.20");
    expect(screen.getByLabelText("GEL per m²").textContent).toBe("GEL 67.56");
    expect(screen.getByLabelText("USD per m²").textContent).toBe("USD 25.71");
    expect(screen.getByRole("heading", { name: "By room" })).toBeTruthy();
    expect(screen.getAllByText("Living room").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "By category" })).toBeTruthy();
    expect(screen.getByText("20 m² × GEL 75 = GEL 1,500")).toBeTruthy();
    expect(screen.getByText("100 m² × USD 20 = USD 2,000.00 → GEL 5,256.20")).toBeTruthy();
    expect(screen.getByText(/1 USD = 2.6281 GEL/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Needs clarification" })).toBeTruthy();
    expect(screen.getByText(/final price is confirmed after reviewing/i)).toBeTruthy();
  });

  it("does not request contact details until consultation is explicitly opened", async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<EstimateResult snapshot={resultSnapshot()} locale="en" />);

    expect(screen.queryByLabelText("Name")).toBeNull();
    expect(screen.queryByLabelText("Phone")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Request a consultation" }));
    expect(screen.getByLabelText("Name")).toBeTruthy();
    expect(screen.getByLabelText("Phone")).toBeTruthy();
    await user.type(screen.getByLabelText("Name"), "Nino");
    await user.type(screen.getByLabelText("Phone"), "+995555000000");
    await user.click(screen.getByRole("button", { name: "Send request" }));
    expect(open).toHaveBeenCalledWith(expect.stringContaining("https://wa.me/995568100801"), "_blank", "noopener,noreferrer");
    open.mockRestore();
  });

  it("renders frozen heating math, category and boiler exclusion", () => {
    render(<EstimateResult snapshot={heatingResultSnapshot()} locale="en" />);

    expect(screen.getAllByText("WC / additional wet room").length).toBeGreaterThan(0);
    expect(screen.getByText("Decorative")).toBeTruthy();
    expect(screen.getByText("2 piece × GEL 400 = GEL 800")).toBeTruthy();
    expect(screen.getByText("Heating")).toBeTruthy();
    expect(screen.getByLabelText("Grand total").textContent).toBe("GEL 800");
    expect(screen.getByText(/heating boiler is selected and purchased separately/i)).toBeTruthy();
  });
});
