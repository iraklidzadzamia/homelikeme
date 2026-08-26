import { getCatalogItem } from "./catalog";
import { parseQuantity } from "./money";

export type SelectionProvenance = "manual" | "automatic" | "automatic-overridden";
export type QuantitySource = "automatic" | "manual";

export interface WorkSelection {
  scopeId: string;
  itemId: string;
  quantity: string;
  provenance: SelectionProvenance;
  sourceItemIds: readonly string[];
  quantitySource?: QuantitySource;
}

export interface DependencyNotice {
  code:
    | "dependency_added"
    | "dependency_quantity_too_low"
    | "included_item_not_charged"
    | "wall_finish_required";
  scopeId: string;
  itemId: string;
  sourceItemId?: string;
}

export interface DependencyContext {
  wetZoneScopeIds?: readonly string[];
  roomFloorAreas?: Readonly<Record<string, string>>;
  existingPlumbingPoints?: Readonly<Record<string, readonly string[]>>;
}

export interface DependencyResult {
  selections: readonly WorkSelection[];
  notices: readonly DependencyNotice[];
}

interface SelectionInput {
  scopeId: string;
  itemId: string;
  quantity: string;
  quantitySource?: QuantitySource;
}

const keyOf = ({ scopeId, itemId }: Pick<WorkSelection, "scopeId" | "itemId">) => `${scopeId}\u0000${itemId}`;

function quantityFromScaled(value: number): string {
  const whole = Math.floor(value / 1_000);
  const fraction = String(value % 1_000).padStart(3, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
}

function quantityIsLower(value: string, required: string): boolean {
  try {
    return parseQuantity(value) < parseQuantity(required);
  } catch {
    return true;
  }
}

function uniqueSelections(selections: readonly WorkSelection[]): WorkSelection[] {
  const unique = new Map<string, WorkSelection>();
  for (const selection of selections) unique.set(keyOf(selection), { ...selection, sourceItemIds: [...selection.sourceItemIds] });
  return [...unique.values()];
}

function findLine(selections: readonly WorkSelection[], scopeId: string, itemId: string): WorkSelection | undefined {
  return selections.find((selection) => selection.scopeId === scopeId && selection.itemId === itemId);
}

function removeLine(selections: WorkSelection[], scopeId: string, itemId: string): void {
  const index = selections.findIndex((selection) => selection.scopeId === scopeId && selection.itemId === itemId);
  if (index >= 0) selections.splice(index, 1);
}

function addAutomatic(
  selections: WorkSelection[],
  notices: DependencyNotice[],
  scopeId: string,
  itemId: string,
  quantity: string,
  sourceItemIds: readonly string[],
): WorkSelection {
  const created: WorkSelection = { scopeId, itemId, quantity, provenance: "automatic", sourceItemIds: [...sourceItemIds] };
  selections.push(created);
  notices.push({ code: "dependency_added", scopeId, itemId, sourceItemId: sourceItemIds[0] });
  return created;
}

function syncAutomaticLine(
  selections: WorkSelection[],
  notices: DependencyNotice[],
  scopeId: string,
  itemId: string,
  quantity: string,
  sourceItemIds: readonly string[],
): void {
  const line = findLine(selections, scopeId, itemId);
  if (!line) {
    addAutomatic(selections, notices, scopeId, itemId, quantity, sourceItemIds);
    return;
  }

  line.sourceItemIds = [...sourceItemIds];
  if (line.provenance === "automatic") line.quantity = quantity;
  if (line.provenance !== "automatic" && quantityIsLower(line.quantity, quantity)) {
    notices.push({ code: "dependency_quantity_too_low", scopeId, itemId, sourceItemId: sourceItemIds[0] });
  }
}

function releaseOrRemoveAutomatic(
  selections: WorkSelection[],
  scopeId: string,
  itemId: string,
  sourceItemId: string,
): void {
  const line = findLine(selections, scopeId, itemId);
  if (!line || !line.sourceItemIds.includes(sourceItemId)) return;

  if (line.provenance === "automatic") {
    removeLine(selections, scopeId, itemId);
  } else if (line.provenance === "automatic-overridden") {
    line.provenance = "manual";
    line.sourceItemIds = [];
  }
}

function resolveHerringbone(selections: WorkSelection[], notices: DependencyNotice[], scopeId: string): void {
  const herringbone = findLine(selections, scopeId, "FL-002");
  if (herringbone) {
    syncAutomaticLine(selections, notices, scopeId, "FL-005", herringbone.quantity, ["FL-002"]);
  } else {
    releaseOrRemoveAutomatic(selections, scopeId, "FL-005", "FL-002");
  }
}

function resolveArchitecture(selections: WorkSelection[], notices: DependencyNotice[], scopeId: string): void {
  if (!findLine(selections, scopeId, "DS-001")) return;
  if (findLine(selections, scopeId, "AR-001")) {
    removeLine(selections, scopeId, "AR-001");
    notices.push({ code: "included_item_not_charged", scopeId, itemId: "AR-001", sourceItemId: "DS-001" });
  }
}

const WET_FLOOR_FINISH_IDS = ["FL-003", "FL-004"] as const;
const WET_WALL_FINISH_IDS = ["WL-004", "WL-005"] as const;
const WET_FINISH_IDS = [...WET_FLOOR_FINISH_IDS, ...WET_WALL_FINISH_IDS] as const;

function resolveWetZone(
  selections: WorkSelection[],
  notices: DependencyNotice[],
  scopeId: string,
  isWetZone: boolean,
  floorArea?: string,
): void {
  const finishes = isWetZone
    ? selections.filter((selection) => selection.scopeId === scopeId && WET_FINISH_IDS.includes(selection.itemId as (typeof WET_FINISH_IDS)[number]))
    : [];

  if (finishes.length) {
    const floorFinishes = finishes.filter((selection) =>
      WET_FLOOR_FINISH_IDS.includes(selection.itemId as (typeof WET_FLOOR_FINISH_IDS)[number]));
    const wallFinishes = finishes.filter((selection) =>
      WET_WALL_FINISH_IDS.includes(selection.itemId as (typeof WET_WALL_FINISH_IDS)[number]));
    const floorRequired = floorFinishes.length
      ? parseQuantity(floorArea || floorFinishes[0].quantity)
      : 0;
    const wallRequired = wallFinishes.reduce((sum, selection) => sum + parseQuantity(selection.quantity), 0);
    const required = floorRequired + wallRequired;
    syncAutomaticLine(
      selections,
      notices,
      scopeId,
      "WT-001",
      quantityFromScaled(required),
      finishes.map((selection) => selection.itemId),
    );
    return;
  }

  const waterproofing = findLine(selections, scopeId, "WT-001");
  if (!waterproofing || !waterproofing.sourceItemIds.some((id) => WET_FINISH_IDS.includes(id as (typeof WET_FINISH_IDS)[number]))) return;
  if (waterproofing.provenance === "automatic") removeLine(selections, scopeId, "WT-001");
  else if (waterproofing.provenance === "automatic-overridden") {
    waterproofing.provenance = "manual";
    waterproofing.sourceItemIds = [];
  }
}

function resolvePair(
  selections: WorkSelection[],
  notices: DependencyNotice[],
  scopeId: string,
  primaryId: string,
  requiredId: string,
  contextAllowsReuse = false,
): void {
  const primary = findLine(selections, scopeId, primaryId);
  if (primary && !contextAllowsReuse) {
    syncAutomaticLine(selections, notices, scopeId, requiredId, primary.quantity, [primaryId]);
  } else if (!primary) {
    releaseOrRemoveAutomatic(selections, scopeId, requiredId, primaryId);
  }
}

function resolvePanel(selections: WorkSelection[], notices: DependencyNotice[], scopeId: string): void {
  if (!findLine(selections, scopeId, "EL-006")) releaseOrRemoveAutomatic(selections, scopeId, "EL-011", "EL-006");
  if (!findLine(selections, scopeId, "EL-011")) releaseOrRemoveAutomatic(selections, scopeId, "EL-006", "EL-011");

  const labor = findLine(selections, scopeId, "EL-006");
  const enclosure = findLine(selections, scopeId, "EL-011");
  if (labor && !enclosure) syncAutomaticLine(selections, notices, scopeId, "EL-011", labor.quantity, ["EL-006"]);
  else if (enclosure && !labor) syncAutomaticLine(selections, notices, scopeId, "EL-006", enclosure.quantity, ["EL-011"]);
}

function resolveWallFinish(selections: WorkSelection[], notices: DependencyNotice[], scopeId: string): void {
  if (!findLine(selections, scopeId, "WL-003")) return;
  if (findLine(selections, scopeId, "WL-001") || findLine(selections, scopeId, "WL-002")) return;
  notices.push({ code: "wall_finish_required", scopeId, itemId: "WL-003" });
}

export function resolveDependencies(
  current: readonly WorkSelection[],
  context: DependencyContext = {},
): DependencyResult {
  const selections = uniqueSelections(current);
  const notices: DependencyNotice[] = [];
  const scopes = new Set(selections.map((selection) => selection.scopeId));
  for (const scopeId of context.wetZoneScopeIds ?? []) scopes.add(scopeId);

  for (const scopeId of scopes) {
    resolveArchitecture(selections, notices, scopeId);
    resolveHerringbone(selections, notices, scopeId);
    resolveWetZone(
      selections,
      notices,
      scopeId,
      context.wetZoneScopeIds?.includes(scopeId) ?? false,
      context.roomFloorAreas?.[scopeId],
    );
    resolvePanel(selections, notices, scopeId);

    const existingPoints = context.existingPlumbingPoints?.[scopeId] ?? [];
    resolvePair(selections, notices, scopeId, "PLB-012", "PLB-008", existingPoints.includes("PLB-008"));
    resolvePair(selections, notices, scopeId, "PLB-014", "PLB-013", existingPoints.includes("PLB-013"));
    resolveWallFinish(selections, notices, scopeId);
  }

  return { selections: uniqueSelections(selections), notices };
}

export function addWorkSelection(
  current: readonly WorkSelection[],
  input: SelectionInput,
  context: DependencyContext = {},
): DependencyResult {
  const item = getCatalogItem(input.itemId);
  if (!item) throw new RangeError("unknown_item");
  if (item.status !== "active") throw new RangeError("inactive_item");
  parseQuantity(input.quantity);

  const selections = uniqueSelections(current);
  const existing = findLine(selections, input.scopeId, input.itemId);
  if (existing) {
    existing.quantity = input.quantity;
    existing.provenance = "manual";
    existing.sourceItemIds = [];
    if (input.quantitySource) existing.quantitySource = input.quantitySource;
  } else {
    selections.push({ ...input, provenance: "manual", sourceItemIds: [] });
  }
  return resolveDependencies(selections, context);
}

export function updateWorkSelection(
  current: readonly WorkSelection[],
  input: SelectionInput,
  context: DependencyContext = {},
): DependencyResult {
  parseQuantity(input.quantity);
  const selections = uniqueSelections(current);
  const selection = findLine(selections, input.scopeId, input.itemId);
  if (!selection) throw new RangeError("selection_not_found");
  selection.quantity = input.quantity;
  if (input.quantitySource) selection.quantitySource = input.quantitySource;
  if (selection.provenance === "automatic") selection.provenance = "automatic-overridden";
  return resolveDependencies(selections, context);
}

export function resetAutomaticSelection(
  current: readonly WorkSelection[],
  target: Pick<SelectionInput, "scopeId" | "itemId">,
  context: DependencyContext = {},
): DependencyResult {
  const selections = uniqueSelections(current);
  const selection = findLine(selections, target.scopeId, target.itemId);
  if (!selection || selection.sourceItemIds.length === 0) throw new RangeError("automatic_selection_not_found");
  selection.provenance = "automatic";
  return resolveDependencies(selections, context);
}

export function removeWorkSelection(
  current: readonly WorkSelection[],
  target: Pick<SelectionInput, "scopeId" | "itemId">,
  context: DependencyContext = {},
): DependencyResult {
  const selections = uniqueSelections(current);
  removeLine(selections, target.scopeId, target.itemId);
  return resolveDependencies(selections, context);
}
