import { CATALOG_VERSION } from "./catalog";
import {
  calculateEstimate,
  type EstimateCalculation,
  type EstimateLine,
  type ExchangeRateSnapshot,
  type ServiceCity,
} from "./calculate";
import type { DependencyContext, WorkSelection } from "./dependencies";
import type { CalculatorLocale, CatalogCategory } from "./types";
import { defaultWetRoomClassification, isRoomType } from "./rooms";
import { CALCULATOR_SCHEMA_VERSION } from "./version";

export type PropertyCondition = "new" | "old" | "partially_renovated";

export interface EstimateProject {
  area: string;
  city: ServiceCity;
  condition: PropertyCondition;
}

export interface EstimateRoom {
  id: string;
  name: string;
  type: string;
  isWetRoom: boolean;
  floorArea: string;
  wallArea: string;
  wallAreaSource?: "automatic" | "manual";
  ceilingArea: string;
  ceilingAreaSource?: "automatic" | "manual";
  perimeter: string;
}

export interface NeedsReviewEntry {
  scopeId: string;
  category: CatalogCategory | "project";
  code: string;
  note?: string;
}

export interface EstimateSnapshot {
  calculationId: string;
  createdAt: string;
  schemaVersion: number;
  catalogVersion: string;
  locale: CalculatorLocale;
  project: EstimateProject;
  rooms: readonly EstimateRoom[];
  selections: readonly WorkSelection[];
  needsReview: readonly NeedsReviewEntry[];
  lines: readonly EstimateLine[];
  scopeSubtotals: Readonly<Record<string, number>>;
  categorySubtotals: EstimateCalculation["categorySubtotals"];
  totalUsdCents: number;
  totalTetri: number;
  cityCoefficient: 1;
  exchangeRate?: ExchangeRateSnapshot;
}

export interface CreateEstimateSnapshotInput {
  calculationId: string;
  createdAt: string;
  locale: CalculatorLocale;
  project: EstimateProject;
  rooms: readonly EstimateRoom[];
  selections: readonly WorkSelection[];
  needsReview: readonly NeedsReviewEntry[];
  dependencyContext?: DependencyContext;
  exchangeRate?: ExchangeRateSnapshot;
}

function conditionReview(project: EstimateProject): NeedsReviewEntry[] {
  if (project.condition === "new") return [];
  return [{ scopeId: "project", category: "project", code: "demolition_manual_quote" }];
}

export function createEstimateSnapshot(input: CreateEstimateSnapshotInput): EstimateSnapshot {
  if (!input.calculationId || !input.createdAt || !input.project.area) throw new RangeError("invalid_snapshot_input");
  const calculation = calculateEstimate({
    city: input.project.city,
    selections: input.selections,
    dependencyContext: input.dependencyContext,
    exchangeRate: input.exchangeRate,
    roomAreasByScope: Object.fromEntries(input.rooms.map((room) => [room.id, room.floorArea])),
  });

  return {
    calculationId: input.calculationId,
    createdAt: input.createdAt,
    schemaVersion: CALCULATOR_SCHEMA_VERSION,
    catalogVersion: CATALOG_VERSION,
    locale: input.locale,
    project: { ...input.project },
    rooms: input.rooms.map((room) => ({ ...room })),
    selections: calculation.normalizedSelections.map((selection) => ({ ...selection, sourceItemIds: [...selection.sourceItemIds] })),
    needsReview: [...conditionReview(input.project), ...input.needsReview.map((entry) => ({ ...entry }))],
    lines: calculation.lines.map((line) => ({
      ...line,
      label: { ...line.label },
      variant: { ...line.variant },
      sourceItemIds: [...line.sourceItemIds],
      ...(line.heating ? { heating: { ...line.heating } } : {}),
    })),
    scopeSubtotals: { ...calculation.scopeSubtotals },
    categorySubtotals: { ...calculation.categorySubtotals },
    totalUsdCents: calculation.totalUsdCents,
    totalTetri: calculation.totalTetri,
    cityCoefficient: calculation.cityCoefficient,
    ...(calculation.exchangeRate ? { exchangeRate: { ...calculation.exchangeRate } } : {}),
  };
}

export function serializeEstimateSnapshot(snapshot: EstimateSnapshot): string {
  return JSON.stringify(snapshot);
}

export function parseEstimateSnapshot(serialized: string): EstimateSnapshot {
  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    throw new RangeError("invalid_snapshot");
  }

  if (!value || typeof value !== "object" || !("schemaVersion" in value)) throw new RangeError("invalid_snapshot");
  const candidate = value as Partial<EstimateSnapshot>;
  if (candidate.schemaVersion !== CALCULATOR_SCHEMA_VERSION) throw new RangeError("unsupported_snapshot_version");
  if (
    typeof candidate.calculationId !== "string" ||
    typeof candidate.createdAt !== "string" ||
    typeof candidate.catalogVersion !== "string" ||
    (candidate.locale !== "ka" && candidate.locale !== "en") ||
    !candidate.project ||
    !Array.isArray(candidate.rooms) ||
    !Array.isArray(candidate.selections) ||
    !Array.isArray(candidate.needsReview) ||
    !Array.isArray(candidate.lines) ||
    typeof candidate.totalTetri !== "number"
  ) {
    throw new RangeError("invalid_snapshot");
  }

  const snapshot = candidate as EstimateSnapshot;
  return {
    ...snapshot,
    rooms: snapshot.rooms.map((room) => ({
      ...room,
      wallAreaSource: room.wallAreaSource === "automatic" || room.wallAreaSource === "manual"
        ? room.wallAreaSource
        : room.wallArea ? "manual" : "automatic",
      ceilingAreaSource: room.ceilingAreaSource === "automatic" || room.ceilingAreaSource === "manual"
        ? room.ceilingAreaSource
        : room.ceilingArea ? "manual" : "automatic",
      isWetRoom: typeof room.isWetRoom === "boolean"
        ? room.isWetRoom
        : defaultWetRoomClassification(isRoomType(room.type) ? room.type : "other"),
    })),
  };
}
