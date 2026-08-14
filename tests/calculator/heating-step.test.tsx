import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";

afterEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/calculator");
});

async function reachHeating(user: ReturnType<typeof userEvent.setup>) {
  render(<CalculatorApp locale="en" />);
  await user.type(screen.getByLabelText("Total area"), "80");
  await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
  await user.click(screen.getByRole("button", { name: "Add room: Bedroom" }));
  await user.click(screen.getByRole("button", { name: "Edit: Bedroom" }));
  await user.type(screen.getByLabelText("Bedroom — Floor area"), "10");
  await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
  await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
  await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
  expect(screen.getByRole("heading", { level: 2, name: "Heating" })).toBeTruthy();
}

describe("room heating step", () => {
  it("supports multiple systems, derived sections, and an editable heated area", async () => {
    const user = userEvent.setup();
    await reachHeating(user);

    expect(screen.getAllByRole("checkbox")).toHaveLength(6);
    const underfloor = screen.getByRole("checkbox", { name: /Underfloor heating — Standard/ });
    const sectional = screen.getByRole("checkbox", { name: /60 cm sectional radiator — White/ });

    await user.click(underfloor);
    const heatedArea = screen.getByLabelText("Bedroom — Heated area");
    expect((heatedArea as HTMLInputElement).value).toBe("10");
    await user.clear(heatedArea);
    await user.type(heatedArea, "6");
    await waitFor(() => expect(screen.getAllByText("GEL 900").length).toBeGreaterThan(0));

    await user.click(sectional);
    expect(screen.getByText("7 sections are required for this room.")).toBeTruthy();
    expect(screen.queryByLabelText(/60 cm sectional radiator — White, quantity/)).toBeNull();
    expect(screen.getAllByText("GEL 1,495").length).toBeGreaterThan(0);

    await user.click(sectional);
    expect((screen.getByRole("checkbox", { name: /Underfloor heating — Standard/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByText("7 sections are required for this room.")).toBeNull();
    expect(screen.getAllByText("GEL 900").length).toBeGreaterThan(0);
  });

  it("blocks leaving the step when heated area is zero or exceeds the room", async () => {
    const user = userEvent.setup();
    await reachHeating(user);
    await user.click(screen.getByRole("checkbox", { name: /Underfloor heating — Standard/ }));

    const heatedArea = screen.getByLabelText("Bedroom — Heated area");
    await user.clear(heatedArea);
    await user.type(heatedArea, "0");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    expect(screen.getByRole("heading", { level: 2, name: "Heating" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("greater than zero");
    expect(heatedArea.getAttribute("aria-invalid")).toBe("true");

    await user.clear(heatedArea);
    await user.type(heatedArea, "11");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    expect(screen.getByRole("heading", { level: 2, name: "Heating" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("cannot exceed the room area");
  });
});
