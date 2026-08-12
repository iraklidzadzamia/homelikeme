import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const site = readFileSync("public/site.js", "utf8");
const styles = readFileSync("public/site.css", "utf8");

describe("home hero calculator entry", () => {
  it("renders a compact localized GET handoff", () => {
    expect(site).toMatch(/<form class="hero-calculator" action="\$\{langPath\('\/calculator'\)\}" method="get"/);
    expect(site).toContain('name="area"');
    expect(site).toContain('name="city"');
    expect(site).toContain('name="condition"');
    expect(site).toContain("t.calculator.start");
    expect(site).not.toContain('class="calculator-step"');
  });

  it("has dedicated desktop and mobile hero form styles", () => {
    expect(styles).toMatch(/\.hero-calculator\{/);
    expect(styles).toMatch(/\.hero-calculator-fields\{/);
    expect(styles).toMatch(/@media\(max-width:800px\)[\s\S]*\.hero-calculator-fields\{/);
  });
});
