import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const indexHtml = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const buildScript = readFileSync(new URL("../scripts/build.mjs", import.meta.url), "utf8");
const calculator = readFileSync(new URL("../app/calculator/page.tsx", import.meta.url), "utf8");
const englishCalculator = readFileSync(new URL("../app/en/calculator/page.tsx", import.meta.url), "utf8");
const russianCalculator = readFileSync(new URL("../app/ru/calculator/page.tsx", import.meta.url), "utf8");
const marketingPage = readFileSync(new URL("../app/[[...slug]]/page.tsx", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");
const robots = readFileSync(new URL("../app/robots.ts", import.meta.url), "utf8");
const siteScript = readFileSync(new URL("../public/site.js", import.meta.url), "utf8");

test("uses the live Vercel origin and all three language alternatives", () => {
  const source = [indexHtml, buildScript, calculator, englishCalculator, russianCalculator, marketingPage, sitemap, robots].join("\n");
  assert.match(source, /https:\/\/homelikeme\.vercel\.app/);
  assert.doesNotMatch(source, /https:\/\/homelikeme\.ge/);
  assert.match(indexHtml, /hreflang="ka"/);
  assert.match(indexHtml, /hreflang="en"/);
  assert.match(indexHtml, /hreflang="ru"/);
  assert.match(buildScript, /"ru"/);
  assert.match(russianCalculator, /alternates/);
  assert.match(marketingPage, /generateMetadata/);
  assert.match(sitemap, /"\/calculator"/);
  assert.match(sitemap, /ru/);
  assert.match(robots, /sitemap/);
  assert.doesNotMatch(siteScript, /document\.title\s*=/);
});
