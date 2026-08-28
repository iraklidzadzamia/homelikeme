import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";
import { EstimateResult } from "../../components/calculator/EstimateResult";
import { CALCULATOR_DRAFT_KEY } from "../../lib/calculator/draft";
import { createEstimateSnapshot } from "../../lib/calculator/snapshot";

afterEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
});

describe("calculator failure recovery", () => {
  it("uses hero values once and preserves the edited draft after a refresh", async () => {
    window.history.replaceState(null, "", "/calculator?area=80&city=batumi&condition=old");
    const user = userEvent.setup();
    const first = render(<CalculatorApp locale="en" />);
    const area = screen.getByLabelText("Total area") as HTMLInputElement;
    await waitFor(() => expect(area.value).toBe("80"));
    expect(window.location.search).toBe("");

    await user.clear(area);
    await user.type(area, "85");
    await waitFor(() => expect(JSON.parse(localStorage.getItem(CALCULATOR_DRAFT_KEY)!).state.project.area).toBe("85"));
    first.unmount();

    render(<CalculatorApp locale="en" />);
    await waitFor(() => expect((screen.getByLabelText("Total area") as HTMLInputElement).value).toBe("85"));
  });

  it("resets an incompatible local draft and tells the customer", async () => {
    localStorage.setItem(CALCULATOR_DRAFT_KEY, JSON.stringify({ schemaVersion: 999, state: {} }));
    render(<CalculatorApp locale="en" />);

    expect((await screen.findByRole("status")).textContent).toContain("draft was reset");
    expect((screen.getByLabelText("Total area") as HTMLInputElement).value).toBe("");
    await waitFor(() => expect(JSON.parse(localStorage.getItem(CALCULATOR_DRAFT_KEY)!).schemaVersion).toBe(1));
  });

  it("lets the customer retry a failed PDF handoff without losing the estimate", async () => {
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
      .mockResolvedValueOnce(Response.json({ error: "pdf_generation_failed" }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({
        url: "https://homelikeme.vercel.app/api/estimate-pdfs/pdf_secure",
        expiresAt: "2026-09-02T10:00:00.000Z",
      }, { status: 201 }));
    const close = vi.fn();
    const replace = vi.fn();
    vi.spyOn(window, "open")
      .mockImplementationOnce(() => ({ close, location: { replace } }) as unknown as Window)
      .mockImplementationOnce(() => ({ close, location: { replace } }) as unknown as Window);
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<EstimateResult
      snapshot={snapshot}
      locale="en"
      sharePayload={{ locale: "en", project: snapshot.project, rooms: [], selections: snapshot.selections, needsReview: [], existingPlumbingPoints: {} }}
    />);

    await user.click(screen.getByRole("button", { name: "Send estimate to WhatsApp" }));
    await user.type(screen.getByLabelText("Name"), "Nino");
    await user.type(screen.getByLabelText("Property address"), "Tbilisi, Vake");
    await user.click(screen.getByRole("button", { name: "Create PDF and open WhatsApp" }));
    expect(await screen.findByText(/PDF could not be created/i)).toBeTruthy();
    expect(close).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Create PDF and open WhatsApp" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith(expect.stringContaining("wa.me/995568100801")));
    expect(screen.getByLabelText("Grand total").textContent).toBe("GEL 800");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
