import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";

afterEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/calculator");
});

describe("project and room flow", () => {
  it("hydrates the hero query into project controls", async () => {
    window.history.replaceState({}, "", "/calculator?area=82.5&city=batumi&condition=old");
    render(<CalculatorApp locale="en" />);

    await waitFor(() => expect((screen.getByLabelText("Total area") as HTMLInputElement).value).toBe("82.5"));
    expect((screen.getByLabelText("City") as HTMLSelectElement).value).toBe("batumi");
    expect((screen.getByLabelText("Property condition") as HTMLSelectElement).value).toBe("old");
  });

  it("creates rooms from a compact manager and expands only the chosen editor", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);

    await user.type(screen.getByLabelText("Total area"), "80");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);

    expect(screen.getByRole("button", { name: "Add room: Living room" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add room: Entrance / hall" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add room: Balcony" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add room: Storage" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Add room: Bedroom" }));
    await user.click(screen.getByRole("button", { name: "Add room: Bedroom" }));
    expect(screen.getByRole("heading", { name: "Bedroom 1" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Bedroom 2" })).toBeTruthy();
    expect(screen.queryByLabelText("Bedroom 1 — Floor area")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Edit: Bedroom 1" }));
    expect(screen.getByLabelText("Bedroom 1 — Floor area")).toBeTruthy();
    expect(screen.queryByLabelText("Bedroom 2 — Floor area")).toBeNull();
    await user.type(screen.getByLabelText("Bedroom 1 — Floor area"), "24");

    await user.click(screen.getByRole("button", { name: "Edit: Bedroom 2" }));
    expect(screen.queryByLabelText("Bedroom 1 — Floor area")).toBeNull();
    expect(screen.getByLabelText("Bedroom 2 — Floor area")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await user.click(screen.getByRole("button", { name: "Edit: Bedroom 1" }));
    expect((screen.getByLabelText("Bedroom 1 — Floor area") as HTMLInputElement).value).toBe("24");
  });

  it("keeps room work by stable id while renaming and confirms populated deletion", async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<CalculatorApp locale="en" />);

    await user.type(screen.getByLabelText("Total area"), "80");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await user.click(screen.getByRole("button", { name: "Add room: Bedroom" }));
    await user.click(screen.getByRole("button", { name: "Edit: Bedroom" }));
    await user.type(screen.getByLabelText("Bedroom — Floor area"), "15");
    await user.selectOptions(screen.getByLabelText("Bedroom — Room type"), "other");
    await user.type(screen.getByLabelText("Other space — Room name"), "Office");

    expect(screen.getByRole("heading", { name: "Office" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Remove room: Office" }));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Office" })).toBeTruthy();

    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Remove room: Office" }));
    expect(screen.queryByRole("heading", { name: "Office" })).toBeNull();
    confirm.mockRestore();
  });

  it("restores an in-progress draft after remount", async () => {
    const user = userEvent.setup();
    const first = render(<CalculatorApp locale="en" />);
    await user.type(screen.getByLabelText("Total area"), "96");
    await waitFor(() => expect(localStorage.length).toBeGreaterThan(0));
    first.unmount();

    render(<CalculatorApp locale="en" />);
    await waitFor(() => expect((screen.getByLabelText("Total area") as HTMLInputElement).value).toBe("96"));
  });
});
