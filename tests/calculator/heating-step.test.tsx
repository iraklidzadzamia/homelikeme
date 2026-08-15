import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";

afterEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/calculator");
});

async function reachHeating(user: ReturnType<typeof userEvent.setup>, roomType: "bedroom" | "wc" = "bedroom") {
  const roomLabel = roomType === "wc" ? "WC / additional wet room" : "Bedroom";
  render(<CalculatorApp locale="en" />);
  await user.type(screen.getByLabelText("Total area"), "80");
  await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
  await user.click(screen.getByRole("button", { name: `Add room: ${roomLabel}` }));
  await user.click(screen.getByRole("button", { name: `Edit: ${roomLabel}` }));
  await user.type(screen.getByLabelText(`${roomLabel} — Floor area`), roomType === "wc" ? "6" : "10");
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

  it("shows one editable towel-rail variant only in wet rooms and keeps other heating selected", async () => {
    const user = userEvent.setup();
    await reachHeating(user, "wc");

    const standard = screen.getByRole("checkbox", { name: "Heated towel rail — Standard" });
    const decorative = screen.getByRole("checkbox", { name: "Heated towel rail — Decorative" });
    const underfloor = screen.getByRole("checkbox", { name: /Underfloor heating — Standard/ });
    await user.click(underfloor);
    await user.click(standard);

    const standardQuantity = screen.getByLabelText("WC / additional wet room — Heated towel rail — Standard, quantity");
    expect((standardQuantity as HTMLInputElement).value).toBe("1");
    await user.clear(standardQuantity);
    await user.type(standardQuantity, "2");
    await waitFor(() => expect(screen.getAllByText("GEL 1,260").length).toBeGreaterThan(0));

    await user.click(decorative);
    expect((standard as HTMLInputElement).checked).toBe(false);
    expect((decorative as HTMLInputElement).checked).toBe(true);
    expect((underfloor as HTMLInputElement).checked).toBe(true);
    const decorativeQuantity = screen.getByLabelText("WC / additional wet room — Heated towel rail — Decorative, quantity");
    expect((decorativeQuantity as HTMLInputElement).value).toBe("1");
    await waitFor(() => expect(screen.getAllByText("GEL 1,300").length).toBeGreaterThan(0));
  });

  it("blocks a fractional towel-rail quantity", async () => {
    const user = userEvent.setup();
    await reachHeating(user, "wc");
    await user.click(screen.getByRole("checkbox", { name: "Heated towel rail — Standard" }));
    const quantity = screen.getByLabelText("WC / additional wet room — Heated towel rail — Standard, quantity");
    await user.clear(quantity);
    await user.type(quantity, "1.5");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    expect(screen.getByRole("heading", { level: 2, name: "Heating" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("positive whole number");
  });
});
