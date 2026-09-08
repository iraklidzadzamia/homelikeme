import { describe, expect, it } from "vitest";

import { CALCULATOR_COPY } from "../../lib/calculator/copy";

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, shape(child)]));
  }
  return typeof value;
}

describe("calculator copy", () => {
  it("keeps every locale structurally identical", () => {
    expect(shape(CALCULATOR_COPY.ka)).toEqual(shape(CALCULATOR_COPY.en));
    expect(shape(CALCULATOR_COPY.ru)).toEqual(shape(CALCULATOR_COPY.en));
  });

  it("contains all nine approved steps", () => {
    expect(CALCULATOR_COPY.ka.steps).toHaveLength(9);
    expect(CALCULATOR_COPY.en.steps).toHaveLength(9);
    expect(CALCULATOR_COPY.ru.steps).toHaveLength(9);
    expect(CALCULATOR_COPY.en.steps[4]).toBe("Heating");
    expect(CALCULATOR_COPY.ru.steps[4]).toBe("Отопление");
    expect(CALCULATOR_COPY.ru.title).toBe("Предварительная смета на ремонт");
  });

  it("contains complete bilingual heating guidance", () => {
    expect(CALCULATOR_COPY.ka.heating.heatedArea).toBe("გასათბობი ფართობი");
    expect(CALCULATOR_COPY.en.heating.heatedArea).toBe("Heated area");
    expect(CALCULATOR_COPY.ka.heating.boilerNote).toContain("ქვაბს");
    expect(CALCULATOR_COPY.en.heating.boilerNote).toContain("boiler");
  });
});
