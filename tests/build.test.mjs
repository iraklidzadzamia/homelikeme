import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

execFileSync("npm", ["run", "build"], { stdio: "inherit" });

const home = await readFile("dist/client/index.html", "utf8");
const server = await readFile("dist/server/index.js", "utf8");
const clientScript = await readFile("dist/client/site.js", "utf8");

assert.match(home, /id="app"/);
assert.match(home, /src="\/site\.js"/);
assert.match(server, /vinext/);
assert.match(clientScript, /Home Like Me/);
