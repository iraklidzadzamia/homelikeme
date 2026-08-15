import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PublicEstimate } from "../../components/calculator/PublicEstimate";
import { createEstimateSnapshot } from "../../lib/calculator/snapshot";

const snapshot = createEstimateSnapshot({
  calculationId: "est_0123456789abcdefghijklmnop",
  createdAt: "2026-08-13T10:00:00.000Z",
  locale: "en",
  project: { area: "20", city: "tbilisi", condition: "new" },
  rooms: [],
  selections: [{ scopeId: "project", itemId: "DR-001", quantity: "1", provenance: "manual", sourceItemIds: [] }],
  needsReview: [],
});

const heatingSnapshot = createEstimateSnapshot({
  calculationId: "est_heating_0123456789abcdefghijk",
  createdAt: "2026-08-14T10:00:00.000Z",
  locale: "en",
  project: { area: "25", city: "tbilisi", condition: "new" },
  rooms: [{ id: "wc", name: "", type: "wc", isWetRoom: true, floorArea: "5", wallArea: "", ceilingArea: "", perimeter: "" }],
  selections: [{ scopeId: "wc", itemId: "HT-007", quantity: "2", provenance: "manual", sourceItemIds: [] }],
  needsReview: [],
});

afterEach(() => vi.unstubAllGlobals());

describe("public immutable estimate", () => {
  it("loads and renders the stored snapshot without contact data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(snapshot)));
    render(<PublicEstimate locale="en" estimateId={snapshot.calculationId} />);

    expect((await screen.findByLabelText("Grand total")).textContent).toBe("GEL 800");
    expect(screen.getByText("Standard interior door")).toBeTruthy();
    expect(screen.queryByLabelText("Name")).toBeNull();
    expect(screen.queryByLabelText("Phone")).toBeNull();
  });

  it("shows localized not-found and storage-unavailable states", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ error: "estimate_not_found" }, { status: 404 })));
    const view = render(<PublicEstimate locale="en" estimateId="est_abcdefghijklmnopqrstuvwxyz" />);
    expect(await screen.findByText("This estimate was not found.")).toBeTruthy();

    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ error: "durable_storage_unavailable" }, { status: 503 })));
    view.rerender(<PublicEstimate locale="ka" estimateId="est_zyxwvutsrqponmlkjihgfedcba" />);
    expect(await screen.findByText("საჯარო სმეტა დროებით მიუწვდომელია.")).toBeTruthy();
  });

  it("renders the frozen public heating calculation", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(heatingSnapshot)));
    render(<PublicEstimate locale="en" estimateId={heatingSnapshot.calculationId} />);

    expect(await screen.findByText("2 piece × GEL 180 = GEL 360")).toBeTruthy();
    expect(screen.getByText("Standard")).toBeTruthy();
    expect(screen.getByText(/heating boiler is selected and purchased separately/i)).toBeTruthy();
  });
});
