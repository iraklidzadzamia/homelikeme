import { getCatalogItem } from "../calculator/catalog";
import type { ExchangeRateSnapshot } from "../calculator/calculate";
import type { WorkSelection } from "../calculator/dependencies";
import { parseQuantity } from "../calculator/money";
import { deriveHeatingSelection, isHeatingItemId, isTowelRailItemId } from "../calculator/heating";
import { defaultWetRoomClassification, isRoomType } from "../calculator/rooms";
import { validateRoomCeilingAllocation } from "../calculator/validation";
import { isWorkItemAvailableForRoom } from "../calculator/applicability";
import {
  createEstimateSnapshot,
  type EstimateProject,
  type EstimateRoom,
  type EstimateSnapshot,
  type NeedsReviewEntry,
} from "../calculator/snapshot";
import type { CalculatorLocale, CatalogCategory } from "../calculator/types";

export const MAX_ESTIMATE_BODY_BYTES = 64 * 1024;
const PUBLIC_ID_PATTERN = /^est_[A-Za-z0-9_-]{24,64}$/;
const CATEGORIES = new Set<CatalogCategory | "project">([
  "project", "design", "flooring", "ceiling", "heating", "walls", "wet_zone", "decor", "skirting", "doors", "plumbing", "electrical", "demolition",
]);
const PROVENANCE = new Set(["manual", "automatic", "automatic-overridden"]);

export interface EstimateCreatePayload {
  locale: CalculatorLocale;
  project: EstimateProject;
  rooms: readonly EstimateRoom[];
  selections: readonly WorkSelection[];
  needsReview: readonly NeedsReviewEntry[];
  existingPlumbingPoints: Readonly<Record<string, readonly string[]>>;
}

export interface EstimateApiRepository {
  insert(snapshot: EstimateSnapshot): Promise<void>;
  findById(calculationId: string): Promise<EstimateSnapshot | null>;
}

export interface EstimateApiDependencies {
  repository: EstimateApiRepository;
  getOfficialRate: () => Promise<ExchangeRateSnapshot>;
  createId: () => string;
  now: () => string;
}

function json(error: string, status: number): Response {
  return Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}

function string(value: unknown): string {
  if (typeof value !== "string") throw new RangeError("invalid_estimate_input");
  return value;
}

function parseProject(value: unknown): EstimateProject {
  const input = record(value);
  if (!input) throw new RangeError("invalid_estimate_input");
  const area = string(input.area);
  if (parseQuantity(area) <= 0) throw new RangeError("invalid_estimate_input");
  if (input.city !== "tbilisi" && input.city !== "batumi") throw new RangeError("invalid_estimate_input");
  if (input.condition !== "new" && input.condition !== "old" && input.condition !== "partially_renovated") {
    throw new RangeError("invalid_estimate_input");
  }
  return { area, city: input.city, condition: input.condition };
}

function parseRoom(value: unknown): EstimateRoom {
  const input = record(value);
  if (!input) throw new RangeError("invalid_estimate_input");
  const room = {
    id: string(input.id),
    name: string(input.name),
    type: string(input.type),
    isWetRoom: input.isWetRoom,
    floorArea: string(input.floorArea),
    wallArea: string(input.wallArea),
    wallAreaSource: input.wallAreaSource === "automatic" || input.wallAreaSource === "manual"
      ? input.wallAreaSource
      : string(input.wallArea) ? "manual" : "automatic",
    ceilingArea: string(input.ceilingArea),
    ceilingAreaSource: input.ceilingAreaSource === "automatic" || input.ceilingAreaSource === "manual"
      ? input.ceilingAreaSource
      : string(input.ceilingArea) ? "manual" : "automatic",
    perimeter: string(input.perimeter),
  };
  if (!room.id || !isRoomType(room.type) || typeof room.isWetRoom !== "boolean" || (room.type === "other" && !room.name.trim())) {
    throw new RangeError("invalid_estimate_input");
  }
  if (room.type !== "other" && room.isWetRoom !== defaultWetRoomClassification(room.type)) {
    throw new RangeError("invalid_wet_room_classification");
  }
  for (const quantity of [room.floorArea, room.wallArea, room.ceilingArea, room.perimeter]) {
    if (quantity) parseQuantity(quantity);
  }
  return room as EstimateRoom;
}

function parseSelection(value: unknown): WorkSelection {
  const input = record(value);
  if (!input || !PROVENANCE.has(String(input.provenance)) || !Array.isArray(input.sourceItemIds)) {
    throw new RangeError("invalid_estimate_input");
  }
  if (typeof input.quantitySource !== "undefined" && input.quantitySource !== "automatic" && input.quantitySource !== "manual") {
    throw new RangeError("invalid_estimate_input");
  }
  const itemId = string(input.itemId);
  const item = getCatalogItem(itemId);
  if (!item) throw new RangeError("unknown_item");
  if (item.status !== "active") throw new RangeError("inactive_item");
  const sourceItemIds = input.sourceItemIds.map(string);
  return {
    scopeId: string(input.scopeId),
    itemId,
    quantity: string(input.quantity),
    provenance: input.provenance as WorkSelection["provenance"],
    sourceItemIds,
    ...(input.quantitySource === "automatic" || input.quantitySource === "manual"
      ? { quantitySource: input.quantitySource }
      : {}),
  };
}

function parseReview(value: unknown): NeedsReviewEntry {
  const input = record(value);
  if (!input || !CATEGORIES.has(input.category as CatalogCategory | "project")) throw new RangeError("invalid_estimate_input");
  return {
    scopeId: string(input.scopeId),
    category: input.category as NeedsReviewEntry["category"],
    code: string(input.code),
    ...(typeof input.note === "string" ? { note: input.note } : {}),
  };
}

function parseExistingPoints(value: unknown): Readonly<Record<string, readonly string[]>> {
  const input = record(value);
  if (!input) throw new RangeError("invalid_estimate_input");
  return Object.fromEntries(Object.entries(input).map(([scopeId, ids]) => {
    if (!Array.isArray(ids) || ids.some((id) => id !== "PLB-008" && id !== "PLB-013")) {
      throw new RangeError("invalid_estimate_input");
    }
    return [scopeId, ids.map(String)];
  }));
}

export function parseEstimateCreatePayload(value: unknown): EstimateCreatePayload {
  const input = record(value);
  if (!input || (input.locale !== "ka" && input.locale !== "en") || !Array.isArray(input.rooms) || !Array.isArray(input.selections) || !Array.isArray(input.needsReview)) {
    throw new RangeError("invalid_estimate_input");
  }
  const rooms = input.rooms.map(parseRoom);
  if (new Set(rooms.map((room) => room.id)).size !== rooms.length) throw new RangeError("duplicate_room");
  const selections = input.selections.map(parseSelection);
  const roomIds = new Set(rooms.map((room) => room.id));
  if (selections.some((selection) => isHeatingItemId(selection.itemId) && !roomIds.has(selection.scopeId))) {
    throw new RangeError("orphan_heating_scope");
  }
  const roomsById = new Map(rooms.map((room) => [room.id, room]));
  for (const selection of selections) {
    if (!isWorkItemAvailableForRoom(selection.itemId, roomsById.get(selection.scopeId))) {
      throw new RangeError("plb_012_requires_kitchen");
    }
  }
  for (const selection of selections) {
    if (getCatalogItem(selection.itemId)?.category === "ceiling" && !roomsById.has(selection.scopeId)) {
      throw new RangeError("orphan_ceiling_scope");
    }
  }
  for (const room of rooms) {
    const allocation = validateRoomCeilingAllocation({ room, selections });
    if (!allocation.valid) throw new RangeError(allocation.code);
    if (allocation.exceeded) throw new RangeError("ceiling_area_exceeded");
  }
  const towelRailScopes = new Set<string>();
  for (const selection of selections) {
    if (!isTowelRailItemId(selection.itemId)) continue;
    const room = roomsById.get(selection.scopeId);
    if (!room?.isWetRoom) throw new RangeError("towel_rail_requires_wet_room");
    if (towelRailScopes.has(selection.scopeId)) throw new RangeError("exclusive_heating_variants");
    towelRailScopes.add(selection.scopeId);
    deriveHeatingSelection(selection.itemId, room.floorArea, selection.quantity);
  }
  return {
    locale: input.locale,
    project: parseProject(input.project),
    rooms,
    selections,
    needsReview: input.needsReview.map(parseReview),
    existingPlumbingPoints: parseExistingPoints(input.existingPlumbingPoints),
  };
}

async function readBoundedJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(declared) && declared > MAX_ESTIMATE_BODY_BYTES) throw new RangeError("body_too_large");
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_ESTIMATE_BODY_BYTES) throw new RangeError("body_too_large");
  try {
    return JSON.parse(text);
  } catch {
    throw new RangeError("invalid_json");
  }
}

export async function handleCreateEstimate(request: Request, dependencies: EstimateApiDependencies): Promise<Response> {
  try {
    const payload = parseEstimateCreatePayload(await readBoundedJson(request));
    const calculationId = dependencies.createId();
    if (!PUBLIC_ID_PATTERN.test(calculationId)) return json("invalid_generated_id", 500);
    const needsUsdRate = payload.selections.some((selection) => {
      const item = getCatalogItem(selection.itemId);
      return item?.status === "active" && item.currency === "USD";
    });
    let exchangeRate: ExchangeRateSnapshot | undefined;
    if (needsUsdRate) {
      try {
        exchangeRate = await dependencies.getOfficialRate();
      } catch {
        return json("official_exchange_rate_unavailable", 503);
      }
    }
    const snapshot = createEstimateSnapshot({
      calculationId,
      createdAt: dependencies.now(),
      locale: payload.locale,
      project: payload.project,
      rooms: payload.rooms,
      selections: payload.selections,
      needsReview: payload.needsReview,
      dependencyContext: {
        wetZoneScopeIds: payload.rooms.filter((room) => room.isWetRoom).map((room) => room.id),
        roomFloorAreas: Object.fromEntries(payload.rooms.map((room) => [room.id, room.floorArea])),
        existingPlumbingPoints: payload.existingPlumbingPoints,
      },
      exchangeRate,
    });
    await dependencies.repository.insert(snapshot);
    const prefix = payload.locale === "en" ? "/en" : "";
    return Response.json(
      { id: calculationId, url: `${new URL(request.url).origin}${prefix}/estimate/${calculationId}` },
      { status: 201, headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof RangeError && error.message === "body_too_large") return json("request_too_large", 413);
    if (error instanceof RangeError) return json(error.message, 400);
    return json("estimate_storage_failed", 503);
  }
}

export async function handleGetEstimate(calculationId: string, dependencies: Pick<EstimateApiDependencies, "repository">): Promise<Response> {
  if (!PUBLIC_ID_PATTERN.test(calculationId)) return json("invalid_estimate_id", 400);
  try {
    const snapshot = await dependencies.repository.findById(calculationId);
    if (!snapshot) return json("estimate_not_found", 404);
    return Response.json(snapshot, { headers: { "cache-control": "public, max-age=60, s-maxage=300" } });
  } catch {
    return json("estimate_storage_failed", 503);
  }
}
