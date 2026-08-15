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

  it("shows area directly on compact room cards and expands only the chosen details", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);

    await user.type(screen.getByLabelText("Total area"), "80");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);

    expect(screen.getByRole("button", { name: "Add room: Living room" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add room: WC / additional wet room" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add room: Entrance / hall" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add room: Balcony" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add room: Storage" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Add room: Bedroom" }));
    await user.click(screen.getByRole("button", { name: "Add room: Bedroom" }));
    expect(screen.getByRole("heading", { name: "Bedroom 1" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Bedroom 2" })).toBeTruthy();
    expect(screen.getByLabelText("Bedroom 1 — Area")).toBeTruthy();
    expect(screen.getByLabelText("Bedroom 2 — Area")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit: Bedroom 1" })).toBeNull();

    await user.type(screen.getByLabelText("Bedroom 1 — Area"), "24");
    await user.click(screen.getByRole("button", { name: "Room details: Bedroom 1" }));
    expect(screen.getByLabelText("Bedroom 1 — Total wall area")).toBeTruthy();
    expect(screen.queryByLabelText("Bedroom 2 — Total wall area")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Room details: Bedroom 2" }));
    expect(screen.queryByLabelText("Bedroom 1 — Total wall area")).toBeNull();
    expect(screen.getByLabelText("Bedroom 2 — Total wall area")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    expect((screen.getByLabelText("Bedroom 1 — Area") as HTMLInputElement).value).toBe("24");
  });

  it("lets a custom room carry an independent wet-room classification", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);

    await user.type(screen.getByLabelText("Total area"), "40");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await user.click(screen.getByRole("button", { name: "Add room: Other space" }));
    await user.click(screen.getByRole("button", { name: "Room details: Other space" }));
    const wetRoom = screen.getByRole("checkbox", { name: "Wet room" });
    expect((wetRoom as HTMLInputElement).checked).toBe(false);
    await user.click(wetRoom);
    expect((wetRoom as HTMLInputElement).checked).toBe(true);
  });

  it("shows the wall-area helper once beside the main room input in both languages", async () => {
    const englishUser = userEvent.setup();
    const english = render(<CalculatorApp locale="en" />);
    await englishUser.type(screen.getByLabelText("Total area"), "40");
    await englishUser.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await englishUser.click(screen.getByRole("button", { name: "Add room: Living room" }));
    await englishUser.click(screen.getByRole("button", { name: "Room details: Living room" }));
    expect(screen.getByLabelText("Living room — Total wall area")).toBeTruthy();
    expect(screen.getAllByText(/total wall area is often roughly three times the floor area/i)).toHaveLength(1);
    english.unmount();
    localStorage.clear();
    window.history.replaceState({}, "", "/calculator");

    const georgianUser = userEvent.setup();
    render(<CalculatorApp locale="ka" />);
    await georgianUser.type(screen.getByLabelText("საერთო ფართობი"), "40");
    await georgianUser.click(screen.getAllByRole("button", { name: "შემდეგი" })[0]);
    await georgianUser.click(screen.getByRole("button", { name: "ოთახის დამატება: მისაღები" }));
    expect(screen.getByLabelText("მისაღები — ფართობი")).toBeTruthy();
    await georgianUser.click(screen.getByRole("button", { name: "ოთახის დეტალები: მისაღები" }));
    expect(screen.getByLabelText("მისაღები — კედლების საერთო ფართობი")).toBeTruthy();
    expect(screen.getAllByText(/კედლების საერთო ფართობი ხშირად დაახლოებით 3-ჯერ მეტია/)).toHaveLength(1);
  });

  it("keeps room work by stable id while renaming and confirms populated deletion", async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<CalculatorApp locale="en" />);

    await user.type(screen.getByLabelText("Total area"), "80");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await user.click(screen.getByRole("button", { name: "Add room: Bedroom" }));
    await user.type(screen.getByLabelText("Bedroom — Area"), "15");
    await user.click(screen.getByRole("button", { name: "Room details: Bedroom" }));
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
