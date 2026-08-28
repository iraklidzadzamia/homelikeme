import type { ExchangeRateSnapshot } from "../calculator/calculate";
import { createEstimateSnapshot, type EstimateSnapshot } from "../calculator/snapshot";
import type { CalculatorLocale } from "../calculator/types";
import { parseEstimateCreatePayload, type EstimateCreatePayload } from "./estimate-api";

const RETENTION_MS = 7 * 24 * 60 * 60 * 1_000;
const TOKEN_PATTERN = /^pdf_([a-z0-9]+)_([A-Za-z0-9_-]{32,96})$/;
const MAX_BODY_BYTES = 96 * 1024;
const MAX_ROOMS = 30;
const MAX_SELECTIONS = 300;
const MAX_REVIEW_ENTRIES = 100;

export interface TemporaryPdfStore {
  put(pathname: string, bytes: Uint8Array): Promise<void>;
  get(pathname: string): Promise<Uint8Array | null>;
  delete(pathname: string): Promise<void>;
}

export interface TemporaryPdfMaintenanceStore {
  list(): Promise<readonly string[]>;
  delete(pathname: string): Promise<void>;
}

export interface TemporaryPdfBuildInput {
  snapshot: EstimateSnapshot;
  locale: CalculatorLocale;
  customerName: string;
  propertyAddress: string;
}

export interface TemporaryPdfDependencies {
  store: TemporaryPdfStore;
  now: () => Date;
  createToken: () => string;
  getOfficialRate: () => Promise<ExchangeRateSnapshot>;
  buildPdf: (input: TemporaryPdfBuildInput) => Promise<Uint8Array>;
}

function json(error: string, status: number): Response {
  return Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
}

function privateValue(value: unknown, maximum: number): string {
  if (typeof value !== "string") throw new RangeError("invalid_personal_data");
  const normalized = value.trim();
  if (!normalized || normalized.length > maximum || /[\u0000-\u001f\u007f]/.test(normalized)) {
    throw new RangeError("invalid_personal_data");
  }
  return normalized;
}

function pathnameFor(token: string): string {
  return `temporary-estimates/${token}.pdf`;
}

function parseToken(token: string): { expiresAt: number } | null {
  const match = TOKEN_PATTERN.exec(token);
  if (!match) return null;
  const expiresAt = Number.parseInt(match[1], 36);
  return Number.isSafeInteger(expiresAt) ? { expiresAt } : null;
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const declared = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) throw new RangeError("body_too_large");
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let text = "";
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new RangeError("body_too_large");
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  }
  const value = JSON.parse(text) as unknown;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new RangeError("invalid_request");
  return value as Record<string, unknown>;
}

function assertEstimateComplexity(value: unknown): void {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const estimate = value as Record<string, unknown>;
  if (
    (Array.isArray(estimate.rooms) && estimate.rooms.length > MAX_ROOMS) ||
    (Array.isArray(estimate.selections) && estimate.selections.length > MAX_SELECTIONS) ||
    (Array.isArray(estimate.needsReview) && estimate.needsReview.length > MAX_REVIEW_ENTRIES) ||
    (estimate.existingPlumbingPoints && typeof estimate.existingPlumbingPoints === "object" &&
      Object.keys(estimate.existingPlumbingPoints).length > MAX_ROOMS)
  ) {
    throw new RangeError("estimate_too_complex");
  }
  if (Array.isArray(estimate.selections) && estimate.selections.some((selection) => {
    if (!selection || typeof selection !== "object" || Array.isArray(selection)) return false;
    const sourceItemIds = (selection as Record<string, unknown>).sourceItemIds;
    return Array.isArray(sourceItemIds) && sourceItemIds.length > 12;
  })) {
    throw new RangeError("estimate_too_complex");
  }
}

export async function handleCreateTemporaryEstimatePdf(
  request: Request,
  dependencies: TemporaryPdfDependencies,
): Promise<Response> {
  try {
    const input = await readJson(request);
    assertEstimateComplexity(input.estimate);
    const estimate = parseEstimateCreatePayload(input.estimate);
    const customerName = privateValue(input.customerName, 120);
    const propertyAddress = privateValue(input.propertyAddress, 240);
    const random = dependencies.createToken();
    if (!/^[A-Za-z0-9_-]{32,96}$/.test(random)) throw new Error("invalid_generated_token");
    const now = dependencies.now();
    const expiresAt = new Date(now.getTime() + RETENTION_MS);
    const publicToken = `pdf_${expiresAt.getTime().toString(36)}_${random}`;
    const exchangeRate = await dependencies.getOfficialRate();
    const snapshot = createEstimateSnapshot({
      calculationId: `temporary_${random.slice(0, 16)}`,
      createdAt: now.toISOString(),
      locale: estimate.locale,
      project: estimate.project,
      rooms: estimate.rooms,
      selections: estimate.selections,
      needsReview: estimate.needsReview,
      dependencyContext: {
        wetZoneScopeIds: estimate.rooms.filter((room) => room.isWetRoom).map((room) => room.id),
        roomFloorAreas: Object.fromEntries(estimate.rooms.map((room) => [room.id, room.floorArea])),
        existingPlumbingPoints: estimate.existingPlumbingPoints,
      },
      exchangeRate,
    });
    const bytes = await dependencies.buildPdf({
      snapshot,
      locale: estimate.locale,
      customerName,
      propertyAddress,
    });
    await dependencies.store.put(pathnameFor(publicToken), bytes);
    return Response.json(
      {
        url: `${new URL(request.url).origin}/api/estimate-pdfs/${publicToken}`,
        expiresAt: expiresAt.toISOString(),
      },
      { status: 201, headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof RangeError && error.message === "body_too_large") return json("request_too_large", 413);
    if (error instanceof RangeError || error instanceof SyntaxError) return json("invalid_request", 400);
    if (error instanceof Error && error.message === "invalid_generated_token") return json("pdf_generation_failed", 500);
    return json("pdf_generation_failed", 503);
  }
}

export async function handleGetTemporaryEstimatePdf(
  token: string,
  dependencies: Pick<TemporaryPdfDependencies, "store" | "now">,
): Promise<Response> {
  const parsed = parseToken(token);
  if (!parsed) return json("invalid_pdf_link", 400);
  const pathname = pathnameFor(token);
  if (dependencies.now().getTime() >= parsed.expiresAt) {
    await dependencies.store.delete(pathname).catch(() => undefined);
    return json("pdf_link_expired", 410);
  }
  try {
    const bytes = await dependencies.store.get(pathname);
    if (!bytes) return json("pdf_not_found", 404);
    return new Response(bytes as BodyInit, {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": 'inline; filename="home-like-me-estimate.pdf"',
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return json("pdf_storage_unavailable", 503);
  }
}

export async function purgeExpiredTemporaryPdfs(
  store: TemporaryPdfMaintenanceStore,
  now: Date,
): Promise<{ deleted: number }> {
  let deleted = 0;
  for (const pathname of await store.list()) {
    const filename = pathname.startsWith("temporary-estimates/") && pathname.endsWith(".pdf")
      ? pathname.slice("temporary-estimates/".length, -".pdf".length)
      : "";
    const parsed = parseToken(filename);
    if (!parsed || parsed.expiresAt > now.getTime()) continue;
    await store.delete(pathname);
    deleted += 1;
  }
  return { deleted };
}
