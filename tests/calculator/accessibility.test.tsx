import { readFileSync } from "node:fs";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";

describe("calculator accessibility", () => {
  it("blocks invalid required data, links the field error, and moves focus to the error summary", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);

    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    const summary = screen.getAllByRole("alert").find(
      (element) => element.tabIndex === -1 && element.textContent?.includes("Enter the total project area"),
    );
    const area = screen.getByLabelText("Total area");
    expect(summary).toBeDefined();
    expect(summary?.textContent).toContain("Enter the total project area");
    expect(document.activeElement).toBe(summary);
    expect(area.getAttribute("aria-invalid")).toBe("true");
    expect(area.getAttribute("aria-describedby")).toBe("project-area-error");
  });

  it("supports keyboard-only progress and focuses the next step heading", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);
    await user.type(screen.getByLabelText("Total area"), "80");
    const next = screen.getAllByRole("button", { name: "Next" })[0];
    next.focus();
    await user.keyboard("{Enter}");

    const rooms = screen.getByRole("heading", { name: "Rooms" });
    await waitFor(() => expect(document.activeElement).toBe(rooms));
  });

  it("includes mobile overflow, safe-area, and reduced-motion protections", () => {
    const css = readFileSync("components/calculator/calculator.module.css", "utf8");
    expect(css).toContain("overflow-x: hidden");
    expect(css).toContain("env(safe-area-inset-bottom)");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });
});
