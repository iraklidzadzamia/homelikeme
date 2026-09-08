import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
const site = readFileSync(new URL("../public/site.js", import.meta.url), "utf8");

test("installs the Google Ads tag and sends the home visit only on localized home pages", () => {
  assert.match(layout, /AW-18436519359/);
  assert.match(layout, /gtag\/js\?id=\$\{GOOGLE_ADS_TAG_ID\}/);
  assert.match(site, /vQd7COjxvPEcEL_rm9dE/);
  assert.match(site, /relativePath === "\/"/);
  assert.match(site, /"conversion"/);
});
