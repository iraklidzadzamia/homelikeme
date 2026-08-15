import { getCatalogItem } from "./catalog";
import {
  resolveDependencies,
  type DependencyContext,
  type WorkSelection,
} from "./dependencies";
import { calculateGelLine, calculateUsdLineCents, convertUsdLine } from "./money";
import {
  deriveHeatingSelection,
  isHeatingItemId,
  isTowelRailItemId,
  normalizeHeatingSelections,
  type HeatingCalculationMeta,
} from "./heating";
import type {
  ActiveCatalogItem,
  CatalogCategory,
  CatalogCurrency,
  CatalogUnit,
  LocalizedText,
} from "./types";
import { validateCatalogSelection } from "./validation";

export type ServiceCity = "tbilisi" | "batumi";

export interface ExchangeRateSnapshot {
  gelPerUsd: string;
  source: string;
  sourceUrl?: string;
  retrievedAt: string;
  validFor: string;
}

export interface EstimateLine {
  scopeId: string;
  itemId: string;
  category: CatalogCategory;
  label: LocalizedText;
  variant: LocalizedText;
  unit: CatalogUnit;
  quantity: string;
  unitPrice: number;
  currency: CatalogCurrency;
  originalTotalMinor: number;
  totalTetri: number;
  provenance: WorkSelection["provenance"];
  sourceItemIds: readonly string[];
  heating?: HeatingCalculationMeta;
}

export interface EstimateCalculation {
  lines: readonly EstimateLine[];
  normalizedSelections: readonly WorkSelection[];
  scopeSubtotals: Readonly<Record<string, number>>;
  categorySubtotals: Partial<Record<CatalogCategory, number>>;
  totalUsdCents: number;
  totalTetri: number;
  cityCoefficient: 1;
  exchangeRate?: ExchangeRateSnapshot;
}

export interface CalculateEstimateInput {
  city: ServiceCity;
  selections: readonly WorkSelection[];
  dependencyContext?: DependencyContext;
  exchangeRate?: ExchangeRateSnapshot;
  roomAreasByScope?: Readonly<Record<string, string>>;
}

function assertNoDuplicateSelections(selections: readonly WorkSelection[]): void {
  const keys = new Set<string>();
  for (const selection of selections) {
    const key = `${selection.scopeId}\u0000${selection.itemId}`;
    if (keys.has(key)) throw new RangeError("duplicate_selection");
    keys.add(key);
  }
}

function validateSelection(selection: WorkSelection): ActiveCatalogItem {
  const item = getCatalogItem(selection.itemId);
  if (!item) throw new RangeError("unknown_item");
  if (item.status !== "active") throw new RangeError("inactive_item");
  const validation = validateCatalogSelection(selection.itemId, selection.quantity);
  if (!validation.valid) throw new RangeError(validation.code);
  return item;
}

export function calculateEstimate({
  city,
  selections: inputSelections,
  dependencyContext,
  exchangeRate,
  roomAreasByScope = {},
}: CalculateEstimateInput): EstimateCalculation {
  if (city !== "tbilisi" && city !== "batumi") throw new RangeError("unsupported_city");
  assertNoDuplicateSelections(inputSelections);
  const normalizedInputSelections = normalizeHeatingSelections(inputSelections, roomAreasByScope);
  for (const selection of normalizedInputSelections) validateSelection(selection);

  const resolved = resolveDependencies(normalizedInputSelections, dependencyContext);
  if (resolved.notices.some((notice) => notice.code === "dependency_quantity_too_low")) {
    throw new RangeError("dependency_quantity_too_low");
  }

  const lines: EstimateLine[] = [];
  const scopeSubtotals: Record<string, number> = {};
  const categorySubtotals: Partial<Record<CatalogCategory, number>> = {};
  let totalUsdCents = 0;
  let totalTetri = 0;

  for (const selection of resolved.selections) {
    const item = validateSelection(selection);
    const validation = validateCatalogSelection(selection.itemId, selection.quantity);
    if (!validation.valid) throw new RangeError(validation.code);
    if (validation.omitted) continue;

    let originalTotalMinor: number;
    let lineTotalTetri: number;
    if (item.currency === "USD") {
      if (!exchangeRate) throw new RangeError("exchange_rate_required");
      originalTotalMinor = calculateUsdLineCents({ unitPriceUsd: item.price, quantity: selection.quantity });
      lineTotalTetri = convertUsdLine({
        unitPriceUsd: item.price,
        quantity: selection.quantity,
        gelPerUsd: exchangeRate.gelPerUsd,
      });
      totalUsdCents += originalTotalMinor;
    } else {
      lineTotalTetri = calculateGelLine({ unitPriceGel: item.price, quantity: selection.quantity });
      originalTotalMinor = lineTotalTetri;
    }

    const heating = isHeatingItemId(item.id)
      ? deriveHeatingSelection(
          item.id,
          roomAreasByScope[selection.scopeId] ?? "",
          item.id === "HT-006" || isTowelRailItemId(item.id) ? selection.quantity : undefined,
        ).meta
      : undefined;

    lines.push({
      scopeId: selection.scopeId,
      itemId: item.id,
      category: item.category,
      label: { ...item.label },
      variant: { ...item.variant },
      unit: item.unit,
      quantity: selection.quantity,
      unitPrice: item.price,
      currency: item.currency,
      originalTotalMinor,
      totalTetri: lineTotalTetri,
      provenance: selection.provenance,
      sourceItemIds: [...selection.sourceItemIds],
      ...(heating ? { heating } : {}),
    });

    scopeSubtotals[selection.scopeId] = (scopeSubtotals[selection.scopeId] ?? 0) + lineTotalTetri;
    categorySubtotals[item.category] = (categorySubtotals[item.category] ?? 0) + lineTotalTetri;
    totalTetri += lineTotalTetri;
  }

  return {
    lines,
    normalizedSelections: resolved.selections,
    scopeSubtotals,
    categorySubtotals,
    totalUsdCents,
    totalTetri,
    cityCoefficient: 1,
    ...(exchangeRate ? { exchangeRate: { ...exchangeRate } } : {}),
  };
}
