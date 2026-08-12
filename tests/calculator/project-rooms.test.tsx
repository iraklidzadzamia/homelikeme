import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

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

  it("adds a room and preserves it while navigating back and forward", async () => {
    const user = userEvent.setup();
    render(<CalculatorApp locale="en" />);

    await user.type(screen.getByLabelText("Total area"), "80");
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await user.click(screen.getByRole("button", { name: "Add room" }));
    await user.clear(screen.getByLabelText("Room name"));
    await user.type(screen.getByLabelText("Room name"), "Living room");
    await user.type(screen.getByLabelText("Floor area"), "24");

    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getAllByRole("button", { name: "Next" })[0]);
    expect((screen.getByLabelText("Room name") as HTMLInputElement).value).toBe("Living room");
    expect((screen.getByLabelText("Floor area") as HTMLInputElement).value).toBe("24");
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
