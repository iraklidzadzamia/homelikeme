import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const page = await readFile(new URL("../app/[[...slug]]/page.tsx", import.meta.url), "utf8");

test("site renderer starts only after React hydration", () => {
  assert.match(page, /import Script from "next\/script"/);
  assert.match(page, /<Script[^>]+src="\/site\.js"[^>]+strategy="afterInteractive"/);
  assert.doesNotMatch(page, /<script[^>]+src="\/site\.js"/);
});
