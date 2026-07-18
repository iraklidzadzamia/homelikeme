import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

execFileSync("node", ["scripts/build.mjs"], { stdio: "inherit" });

const englishHome = await readFile("dist/en/index.html", "utf8");
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const robots = await readFile("dist/robots.txt", "utf8");

assert.match(englishHome, /<link rel="canonical" href="https:\/\/homelikeme\.ge\/en\/"/);
assert.match(englishHome, /Home Like Me — Interior, renovation, construction/);
assert.match(sitemap, /https:\/\/homelikeme\.ge\/projects\/vake-duplex-interior/);
assert.match(sitemap, /https:\/\/homelikeme\.ge\/en\/projects\/saguramo-green-frame/);
assert.match(robots, /Sitemap: https:\/\/homelikeme\.ge\/sitemap\.xml/);
