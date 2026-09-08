import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const site = readFileSync(new URL("../public/site.js", import.meta.url), "utf8");

test("renders a Russian marketing version from /ru routes", () => {
  assert.match(site, /ru:\s*\{/);
  assert.match(site, /path === "\/ru" \|\| path\.startsWith\("\/ru\/"\)/);
  assert.match(site, /Ремонт, дизайн и строительство в Грузии/);
  assert.match(site, /Рассчитать стоимость ремонта/);
});
