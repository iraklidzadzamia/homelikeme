import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const site = readFileSync(new URL("../public/site.js", import.meta.url), "utf8");

test("Georgian pricing copy keeps approved starting-price terms", () => {
  assert.match(site, /prices: "საწყისი ფასები"/);
  assert.match(
    site,
    /რემონტის ღირებულება მოიცავს სამუშაოებს, ჩვენს მასალებს, სანტექნიკას, შიდა კარებსა და განათებას\. ავეჯი და ტექნიკა ფასში არ შედის\./,
  );
  assert.doesNotMatch(site, /რემონტის ღირებულება მოიცავს სამუშაოებსა და შავ მასალებს/);
});
