import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Vinext declares its required RSC plugin directly for clean Vercel installs", async () => {
  const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));

  assert.equal(packageJson.devDependencies["@vitejs/plugin-rsc"], "0.5.26");
});
