import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Vercel uses its native Next.js deployment output", async () => {
  const config = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));

  assert.equal(config.framework, "nextjs");
  assert.equal(config.buildCommand, "npm run build:vercel");
  assert.equal("outputDirectory" in config, false);
});

test("temporary estimate cleanup uses a Hobby-compatible daily cron", async () => {
  const config = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));

  assert.deepEqual(config.crons, [{
    path: "/api/maintenance/temporary-estimates",
    schedule: "0 3 * * *",
  }]);
});
