import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../public/site.js", import.meta.url), "utf8");
const styles = await readFile(new URL("../public/site.css", import.meta.url), "utf8");

test("interface arrows use the shared accessible SVG icon system", () => {
  assert.doesNotMatch(source, /[↗→↓←]/, "Unicode arrow glyphs must not be used as interface icons");
  assert.match(source, /function icon\(name\)/, "A shared icon renderer is required");
  assert.match(source, /class="ui-icon ui-icon-\$\{name\}"/, "Every icon must expose its variant class");
  assert.match(source, /aria-hidden="true"/, "Decorative icons must be hidden from assistive technology");
  assert.match(source, /viewBox="0 0 24 24"/, "Icons must share a 24 × 24 drawing grid");

  for (const name of ["external", "forward", "down", "check"]) {
    assert.match(source, new RegExp(`${name}:`), `Missing ${name} icon variant`);
    assert.match(source, new RegExp(`icon\\("${name}"\\)`), `${name} icon is not used`);
  }
});

test("icon layout keeps the mobile back link aligned and removes glyph-only CSS", () => {
  assert.doesNotMatch(styles, /\.back-link\{display:block/, "Mobile CSS must preserve the icon-and-label flex gap");
  assert.doesNotMatch(
    styles,
    /\.button b|\.text-link b|\.service-card>b|\.project-card>b|\.included b|\.contact-big b/,
    "Glyph-only selectors must be removed",
  );
});
