import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";
import { saveCalculatorDraft } from "../../lib/calculator/draft";
import { createInitialCalculatorState } from "../../lib/calculator/state";

const googleAds = window as typeof window & { gtag?: ReturnType<typeof vi.fn> };

afterEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/calculator");
  delete googleAds.gtag;
});

describe("Google Ads calculator conversions", () => {
  it("tracks the calculator visit and its first successful next step once", async () => {
    const user = userEvent.setup();
    googleAds.gtag = vi.fn();
    render(<CalculatorApp locale="en" />);

    await waitFor(() => expect(googleAds.gtag).toHaveBeenCalledWith("event", "conversion", {
      send_to: "AW-18436519359/LDcoCOvxvPEcEL_rm9dE",
    }));

    await user.type(screen.getByLabelText("Total area"), "80");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    expect(googleAds.gtag).toHaveBeenCalledWith("event", "conversion", {
      send_to: "AW-18436519359/FaNHCO7xvPEcEL_rm9dE",
    });

    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    expect(googleAds.gtag.mock.calls.filter(([, , data]) => data?.send_to === "AW-18436519359/FaNHCO7xvPEcEL_rm9dE")).toHaveLength(1);
  });

  it("tracks reaching the result screen once", async () => {
    const user = userEvent.setup();
    googleAds.gtag = vi.fn();
    const state = createInitialCalculatorState({ area: "80" });
    saveCalculatorDraft(localStorage, { ...state, currentStep: 7 });
    render(<CalculatorApp locale="en" />);

    await screen.findByRole("heading", { name: "Doors and decor" });
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await screen.findByRole("heading", { name: "Result" });
    expect(googleAds.gtag).toHaveBeenCalledWith("event", "conversion", {
      send_to: "AW-18436519359/EFy8CL_8xfEcEL_rm9dE",
    });

    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    expect(googleAds.gtag.mock.calls.filter(([, , data]) => data?.send_to === "AW-18436519359/EFy8CL_8xfEcEL_rm9dE")).toHaveLength(1);
  });
});
