import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";

afterEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/calculator");
});

async function reachSurfaces(user: ReturnType<typeof userEvent.setup>, roomType = "living") {
  const roomLabel = roomType === "bathroom" ? "Bathroom" : "Living room";
  await user.type(screen.getByLabelText("Total area"), "80");
  await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
  await user.click(screen.getByRole("button", { name: `Add room: ${roomLabel}` }));
  await user.type(screen.getByLabelText(`${roomLabel} — Area`), "20");
  await user.click(screen.getByRole("button", { name: `Room details: ${roomLabel}` }));
  await user.type(screen.getByLabelText(`${roomLabel} — Total wall area`), "45");
  await user.type(screen.getByLabelText(`${roomLabel} — Ceiling area`), "20");
  await user.type(screen.getByLabelText(`${roomLabel} — Perimeter`), "18");
  await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
}

describe("room work selection steps", () => {
  it("explains why skirting cannot be selected before room geometry is entered", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);
    await user.type(screen.getByLabelText("Total area"), "80");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await user.click(screen.getByRole("button", { name: "Add room: Living room" }));
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);

    expect((screen.getByRole("checkbox", { name: /Standard skirting — Standard/ }) as HTMLInputElement).disabled).toBe(true);
    expect(screen.getAllByText("Enter the room area or exact perimeter to estimate skirting.")).toHaveLength(2);
  });

  it("allows ceiling finishes to share the room ceiling area", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);
    await reachSurfaces(user);
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);

    await user.click(screen.getByRole("checkbox", { name: /Gypsum-board ceiling — Single-level/ }));
    const gypsum = screen.getByLabelText("Gypsum-board ceiling — Single-level, quantity");
    await user.clear(gypsum);
    await user.type(gypsum, "12");
    await user.click(screen.getByRole("checkbox", { name: /Stretch ceiling — Standard/ }));
    const stretch = screen.getByLabelText("Stretch ceiling — Standard, quantity");
    await user.clear(stretch);
    await user.type(stretch, "8");

    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    expect(screen.getByRole("heading", { name: "Heating" })).toBeTruthy();
  });

  it("blocks a ceiling allocation that exceeds the room ceiling area", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);
    await reachSurfaces(user);
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);

    await user.click(screen.getByRole("checkbox", { name: /Gypsum-board ceiling — Single-level/ }));
    await user.click(screen.getByRole("checkbox", { name: /Stretch ceiling — Standard/ }));
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);

    expect(screen.getByRole("heading", { name: "Ceilings", level: 2 })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toMatch(/exceeds the ceiling area/i);
  });

  it("reacts to Herringbone with an editable automatic self-leveling line", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);
    await reachSurfaces(user);

    await user.click(screen.getByRole("checkbox", { name: /Laminate — Herringbone/ }));
    expect(screen.getByText(/added automatically/i)).toBeTruthy();
    expect(screen.getAllByText("GEL 3,100").length).toBeGreaterThan(0);

    const herringboneQuantity = screen.getByLabelText("Laminate — Herringbone, quantity");
    await user.clear(herringboneQuantity);
    await user.type(herringboneQuantity, "22");
    expect(screen.getAllByText("GEL 3,410").length).toBeGreaterThan(0);

    const levelingQuantity = screen.getByLabelText("Self-leveling floor — Standard, quantity");
    await user.clear(levelingQuantity);
    await user.type(levelingQuantity, "25");
    expect(screen.getByRole("button", { name: "Use automatic quantity" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Use automatic quantity" }));
    expect((levelingQuantity as HTMLInputElement).value).toBe("22");
  });

  it("adds waterproofing once for relevant finishes in a wet-zone room", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);
    await reachSurfaces(user, "bathroom");

    await user.click(screen.getByRole("checkbox", { name: /Ceramic floor tile — Floor/ }));
    expect(screen.getByRole("checkbox", { name: /Waterproofing — Standard/ })).toBeTruthy();
    expect(screen.getAllByText(/added automatically/i)).toHaveLength(1);
  });

  it("prefills selected skirting from room geometry and keeps it editable", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);
    await reachSurfaces(user);

    await user.click(screen.getByRole("checkbox", { name: /Standard skirting — Standard/ }));
    const quantity = screen.getByLabelText("Standard skirting — Standard, quantity") as HTMLInputElement;
    expect(quantity.value).toBe("18");
    expect(screen.getByText(/estimated automatically from the room area/i)).toBeTruthy();

    await user.clear(quantity);
    await user.type(quantity, "17.5");
    expect(quantity.value).toBe("17.5");
  });

  it("keeps advice requests unresolved and adds electrical panel enclosure automatically", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);
    await reachSurfaces(user);

    await user.click(screen.getAllByRole("checkbox", { name: "I don't know — advise me" })[0]);
    expect(screen.getAllByText("Needs clarification").length).toBeGreaterThan(0);

    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);

    const projectSection = screen.getByRole("group", { name: "Project-wide electrical work" });
    expect(within(projectSection).getByRole("checkbox", { name: /Residual Current Circuit Breaker \(RCCB\)/ })).toBeTruthy();
    expect(within(projectSection).getByText(/disconnects the electricity for safety if electrical leakage is detected/i)).toBeTruthy();
    expect(within(projectSection).getByText(/protect electrical appliances when the supply voltage is unstable or unsafe/i)).toBeTruthy();
    await user.click(within(projectSection).getByRole("checkbox", { name: /Electrical-panel assembly labor/ }));
    expect(within(projectSection).getByRole("checkbox", { name: /Electrical-panel enclosure/ })).toBeTruthy();
    expect(within(projectSection).getByText(/added automatically/i)).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText("GEL 260").length).toBeGreaterThan(0));
  });

  it("shows the complete kitchen sink only in kitchen rooms", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);
    await user.type(screen.getByLabelText("Total area"), "80");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await user.click(screen.getByRole("button", { name: "Add room: Living room" }));
    await user.click(screen.getByRole("button", { name: "Add room: Kitchen" }));
    await user.type(screen.getByLabelText("Living room — Area"), "20");
    await user.type(screen.getByLabelText("Kitchen — Area"), "12");
    for (let step = 0; step < 4; step += 1) {
      await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    }

    expect(screen.getByRole("heading", { name: "Plumbing", level: 2 })).toBeTruthy();
    expect(screen.getAllByRole("checkbox", { name: /Complete kitchen sink with standard mixer/ })).toHaveLength(1);
  });
});
