import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import opentype from "opentype.js";

const fontPath = new URL("../public/fonts/sanet-georgian.otf", import.meta.url);
const styles = readFileSync(new URL("../public/site.css", import.meta.url), "utf8");
const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
const staticIndex = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const legacyToMkhedruli = [
  ["a", "ა"], ["b", "ბ"], ["g", "გ"], ["d", "დ"], ["e", "ე"], ["v", "ვ"],
  ["z", "ზ"], ["T", "თ"], ["i", "ი"], ["k", "კ"], ["l", "ლ"], ["m", "მ"],
  ["n", "ნ"], ["o", "ო"], ["p", "პ"], ["J", "ჟ"], ["r", "რ"], ["s", "ს"],
  ["t", "ტ"], ["u", "უ"], ["f", "ფ"], ["q", "ქ"], ["R", "ღ"], ["y", "ყ"],
  ["S", "შ"], ["C", "ჩ"], ["c", "ც"], ["Z", "ძ"], ["w", "წ"], ["W", "ჭ"],
  ["x", "ხ"], ["j", "ჯ"], ["h", "ჰ"],
];

test("Sanet web font contains modern Georgian Unicode without Latin substitutions", () => {
  assert.equal(existsSync(fontPath), true, "Generated Sanet Georgian font is missing");
  const font = opentype.loadSync(fontPath.pathname);
  assert.equal(font.tables.head.created, 946684800, "Font generation timestamp must be reproducible");
  assert.equal(font.tables.head.modified, 946684800, "Font modification timestamp must be reproducible");

  for (const [legacy, georgian] of legacyToMkhedruli) {
    const glyph = font.charToGlyph(georgian);
    assert.notEqual(glyph.index, 0, `${georgian} must resolve to a real glyph`);
    assert.equal(glyph.name, legacy, `${georgian} must keep the expected Sanet legacy glyph`);
    assert.equal(font.charToGlyphIndex(legacy), 0, `Latin ${legacy} must stay outside the web font mapping`);
  }
});

test("Sanet is applied only to Georgian display typography", () => {
  assert.match(styles, /@font-face\{font-family:'Sanet Georgian'/);
  assert.match(styles, /font-display:block/);
  assert.match(styles, /unicode-range:U\+10D0-10F0/);
  assert.match(styles, /html\[lang="ka"\].*--display:'Sanet Georgian'/);
  assert.doesNotMatch(styles, /html\[lang="en"\].*Sanet Georgian/);
  assert.match(
    styles,
    /html\[lang="ka"\].*overflow-wrap:anywhere/,
    "Long Georgian display words must not create horizontal mobile overflow",
  );
  assert.match(styles, /@media\(max-width:800px\)\{html\[lang="ka"\] \.page-hero h1\{font-size:clamp\(/);
  assert.match(styles, /html\[lang="ka"\] \.contact-page h1\{font-size:clamp\(/);

  const displayRule = styles.match(/html\[lang="ka"\] :is\((.+?)\)\{([^}]*)\}/);
  assert.ok(displayRule, "Georgian display selector is missing");
  assert.match(displayRule[2], /font-family:var\(--display\)/);
  assert.doesNotMatch(
    displayRule[1],
    /(?:^|,)\.section h2(?:,|$)|\.project-detail-head dd|\.service-price h2|\.contact-big a/,
    "Metadata, price statements, and contact links must keep their existing typography",
  );
  assert.match(displayRule[1], /\.section:not\(\.service-price\) h2/);
  assert.doesNotMatch(
    displayRule[2],
    /max-inline-size/,
    "Georgian display rules must preserve the existing desktop width constraints",
  );
});

test("Sanet is preloaded before client-rendered Georgian headings", () => {
  for (const [renderer, source] of [["Next", layout], ["static", staticIndex]]) {
    const preload = source.match(/<link[\s\S]*?rel="preload"[\s\S]*?>/);
    assert.ok(preload, `Sanet font preload is missing from the ${renderer} document head`);
    assert.match(preload[0], /href="\/fonts\/sanet-georgian\.otf"/);
    assert.match(preload[0], /as="font"/);
    assert.match(preload[0], /type="font\/otf"/);
    assert.match(preload[0], /crossOrigin="anonymous"|crossorigin="anonymous"/);
  }
});
