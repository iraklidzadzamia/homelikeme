import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import EnglishCalculatorPage from "../../app/en/calculator/page";
import GeorgianCalculatorPage from "../../app/calculator/page";
import RussianCalculatorPage from "../../app/ru/calculator/page";

describe("calculator routes", () => {
  it("renders the Georgian calculator at its exact page component", () => {
    render(<GeorgianCalculatorPage />);
    expect(screen.getByRole("heading", { level: 1, name: "რემონტის წინასწარი ხარჯთაღრიცხვა" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("ka");
  });

  it("renders the English calculator at its exact page component", () => {
    render(<EnglishCalculatorPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Preliminary Renovation Estimate" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("en");
  });

  it("renders the Russian calculator at its exact page component", () => {
    render(<RussianCalculatorPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Предварительная смета на ремонт" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("ru");
  });
});
