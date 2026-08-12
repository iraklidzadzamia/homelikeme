import { DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES, handleImageOptimization } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { fetchOfficialUsdRate } from "../lib/calculator/exchange-rate";
import { handleCreateEstimate, handleGetEstimate, type EstimateApiDependencies } from "../lib/server/estimate-api";
import { createEstimateRepository, initializeEstimateSchema, type D1DatabaseLike } from "../lib/server/estimate-repository";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  IMAGES: { input(stream: ReadableStream): { transform(options: Record<string, unknown>): { output(options: { format: string; quality: number }): Promise<{ response(): Response }> } } };
}

let initializedDatabase: D1DatabaseLike | undefined;
let initialization: Promise<void> | undefined;

async function estimateDependencies(env: Env): Promise<EstimateApiDependencies> {
  if (!env.DB) throw new Error("durable_storage_unavailable");
  const database = env.DB as unknown as D1DatabaseLike;
  if (initializedDatabase !== database || !initialization) {
    initializedDatabase = database;
    initialization = initializeEstimateSchema(database);
  }
  await initialization;
  return {
    repository: createEstimateRepository(database),
    getOfficialRate: fetchOfficialUsdRate,
    createId: () => `est_${crypto.randomUUID().replaceAll("-", "")}`,
    now: () => new Date().toISOString(),
  };
}

function storageUnavailable(): Response {
  return Response.json({ error: "durable_storage_unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const pathname = new URL(request.url).pathname;
    if (pathname === "/api/estimates" && request.method === "POST") {
      try {
        return await handleCreateEstimate(request, await estimateDependencies(env));
      } catch {
        return storageUnavailable();
      }
    }
    const estimateMatch = /^\/api\/estimates\/([^/]+)$/.exec(pathname);
    if (estimateMatch && request.method === "GET") {
      try {
        return await handleGetEstimate(decodeURIComponent(estimateMatch[1]), await estimateDependencies(env));
      } catch {
        return storageUnavailable();
      }
    }
    if (pathname === "/_vinext/image") {
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => (await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality })).response(),
      }, [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES]);
    }
    return handler.fetch(request, env, ctx);
  },
};
