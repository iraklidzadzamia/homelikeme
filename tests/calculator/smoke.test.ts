import { describe, expect, it } from "vitest";

import { CALCULATOR_SCHEMA_VERSION } from "../../lib/calculator/version";

describe("calculator core", () => {
  it("starts with schema version 1", () => {
    expect(CALCULATOR_SCHEMA_VERSION).toBe(1);
  });
});
