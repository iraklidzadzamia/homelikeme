import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const dist = resolve(root, "dist");

await rm(dist, { recursive: true, force: true });
await mkdir(resolve(dist, "server"), { recursive: true });
await cp(resolve(root, "public"), dist, { recursive: true });
await mkdir(resolve(dist, ".openai"), { recursive: true });
await cp(resolve(root, ".openai", "hosting.json"), resolve(dist, ".openai", "hosting.json"));
await writeFile(resolve(dist, "server", "index.js"), `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404 || /\\.[a-z0-9]+$/i.test(url.pathname)) return asset;
    return env.ASSETS.fetch(new Request(new URL('/index.html', request.url), request));
  }
};\n`);
console.log("Home Like Me build complete.");
