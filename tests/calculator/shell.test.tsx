import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";
import { CALCULATOR_COPY } from "../../lib/calculator/copy";

describe("calculator application shell", () => {
  it("shows the approved eight-step progress and a zero initial total", () => {
    render(<CalculatorApp locale="en" />);

    for (const step of CALCULATOR_COPY.en.steps) expect(screen.getAllByText(step).length).toBeGreaterThan(0);
    expect(screen.getAllByText("GEL 0").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Skip to calculator" }).getAttribute("href")).toBe("#calculator-main");
    expect(screen.getAllByText("Project").find((node) => node.closest("li"))?.closest("li")?.getAttribute("aria-current")).toBe("step");
  });

  it("moves forward and backward without leaving the shell", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);

    await user.type(screen.getByLabelText("Total area"), "80");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    expect(screen.getByRole("heading", { level: 2, name: "Rooms" })).toBeTruthy();
    expect(screen.getAllByText("Rooms").find((node) => node.closest("li"))?.closest("li")?.getAttribute("aria-current")).toBe("step");

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { level: 2, name: "Project" })).toBeTruthy();
  });
});
