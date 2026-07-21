import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import test from "node:test";

const run = promisify(execFile);

test("the Vercel Next.js build command does not type-check Cloudflare-only worker code", async () => {
  const { stdout } = await run("npm", ["run", "build:vercel"], {
    cwd: new URL("..", import.meta.url),
  });

  assert.match(stdout, /Compiled successfully/);
});
