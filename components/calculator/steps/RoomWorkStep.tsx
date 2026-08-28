import type { Dispatch } from "react";

import { getSelectableCatalog } from "../../../lib/calculator/catalog";
import type { CalculatorCopy } from "../../../lib/calculator/copy";
import type { WorkSelection } from "../../../lib/calculator/dependencies";
import type { CalculatorAction, CalculatorState } from "../../../lib/calculator/state";
import type { CalculatorLocale, CatalogCategory, ActiveCatalogItem } from "../../../lib/calculator/types";
import { formatRoomDisplayName } from "../../../lib/calculator/rooms";
import { AutomaticLineNotice } from "../AutomaticLineNotice";
import { estimateSkirtingQuantity, isSkirtingItemId } from "../../../lib/calculator/skirting";
import { isWorkItemAvailableForRoom } from "../../../lib/calculator/applicability";
import styles from "../calculator.module.css";

const PROJECT_ELECTRICAL_IDS = new Set(["EL-006", "EL-009", "EL-010", "EL-011", "EL-012", "EL-013"]);

function itemName(item: ActiveCatalogItem, locale: CalculatorLocale): string {
  return `${item.label[locale]} — ${item.variant[locale]}`;
}

function defaultQuantity(item: ActiveCatalogItem, room?: CalculatorState["rooms"][number]): string {
  if (!room) return "1";
  if (isSkirtingItemId(item.id)) {
    try {
      return estimateSkirtingQuantity(room);
    } catch {
      return "0";
    }
  }
  if (item.unit === "linear_m") return room.perimeter || "1";
  if (item.unit !== "m2") return "1";
  if (item.category === "ceiling") return room.ceilingArea || room.floorArea || "1";
  if (item.category === "walls" || item.category === "decor") return room.wallArea || "1";
  return room.floorArea || "1";
}

function selectionFor(state: CalculatorState, scopeId: string, itemId: string): WorkSelection | undefined {
  return state.selections.find((selection) => selection.scopeId === scopeId && selection.itemId === itemId);
}

function WorkItem({
  item,
  scopeId,
  room,
  state,
  locale,
  copy,
  dispatch,
}: {
  item: ActiveCatalogItem;
  scopeId: string;
  room?: CalculatorState["rooms"][number];
  state: CalculatorState;
  locale: CalculatorLocale;
  copy: CalculatorCopy;
  dispatch: Dispatch<CalculatorAction>;
}) {
  const selection = selectionFor(state, scopeId, item.id);
  const name = itemName(item, locale);
  const automatic = selection?.provenance === "automatic";
  let skirtingNeedsGeometry = false;
  if (!selection && room && isSkirtingItemId(item.id)) {
    try {
      estimateSkirtingQuantity(room);
    } catch {
      skirtingNeedsGeometry = true;
    }
  }
  return (
    <div className={styles.workItem} data-selected={selection ? true : undefined}>
      <label className={styles.workChoice}>
        <input
          type="checkbox"
          aria-label={name}
          checked={Boolean(selection)}
          disabled={automatic || skirtingNeedsGeometry}
          onChange={(event) =>
            dispatch({
              type: "selection/toggle",
              scopeId,
              itemId: item.id,
              quantity: defaultQuantity(item, room),
              selected: event.target.checked,
            })
          }
        />
        <span>
          <strong>{name}</strong>
          <small>{item.price} {item.currency} / {copy.work.units[item.unit]}</small>
        </span>
      </label>
      {item.customerNote ? <small className={styles.customerNote}>{item.customerNote[locale]}</small> : null}
      {skirtingNeedsGeometry ? <small className={styles.workPrerequisite}>{copy.work.skirtingAreaRequired}</small> : null}
      {selection ? (
        <div className={styles.workQuantity}>
          <label>
            <span>{copy.work.quantity}</span>
            <input
              aria-label={`${name}, ${copy.work.quantity}`}
              type="number"
              min="0"
              step={item.unit === "piece" || item.unit === "point" || item.unit === "room" || item.unit === "section" || item.unit === "segment" ? "1" : "0.1"}
              inputMode="decimal"
              value={selection.quantity}
              onChange={(event) => dispatch({ type: "selection/set", scopeId, itemId: item.id, quantity: event.target.value })}
            />
          </label>
          <AutomaticLineNotice selection={selection} copy={copy} dispatch={dispatch} />
          {isSkirtingItemId(item.id) ? <small className={styles.skirtingEstimateHelp}>{copy.work.skirtingEstimate}</small> : null}
        </div>
      ) : null}
    </div>
  );
}

export function RoomWorkStep({
  state,
  locale,
  copy,
  categories,
  dispatch,
  includeProjectElectrical = false,
}: {
  state: CalculatorState;
  locale: CalculatorLocale;
  copy: CalculatorCopy;
  categories: readonly CatalogCategory[];
  dispatch: Dispatch<CalculatorAction>;
  includeProjectElectrical?: boolean;
}) {
  if (state.rooms.length === 0 && !includeProjectElectrical) return <p className={styles.emptyState}>{copy.work.noRooms}</p>;

  const projectItems = includeProjectElectrical
    ? getSelectableCatalog("electrical").filter((item) => PROJECT_ELECTRICAL_IDS.has(item.id))
    : [];

  return (
    <div className={styles.stepBody}>
      {state.rooms.map((room) => (
        <section className={styles.roomWork} key={room.id}>
          <h3>{formatRoomDisplayName(state.rooms, room.id, locale)}</h3>
          {categories.map((category) => {
            const items = getSelectableCatalog(category).filter((item) =>
              !PROJECT_ELECTRICAL_IDS.has(item.id) && isWorkItemAvailableForRoom(item.id, room));
            if (!items.length) return null;
            const reviewCode = `advise_${category}`;
            const needsReview = state.needsReview.some(
              (entry) => entry.scopeId === room.id && entry.category === category && entry.code === reviewCode,
            );
            return (
              <div className={styles.workCategory} key={category}>
                <h4>{copy.work.categories[category as keyof typeof copy.work.categories]}</h4>
                {items.map((item) => (
                  <WorkItem key={item.id} item={item} scopeId={room.id} room={room} state={state} locale={locale} copy={copy} dispatch={dispatch} />
                ))}
                <label className={styles.adviceChoice}>
                  <input
                    type="checkbox"
                    aria-label={copy.work.advise}
                    checked={needsReview}
                    onChange={(event) => dispatch({ type: "review/toggle", scopeId: room.id, category, selected: event.target.checked })}
                  />
                  <span>{copy.work.advise}</span>
                </label>
              </div>
            );
          })}
          {categories.includes("plumbing") ? (
            <div className={styles.existingPoints}>
              {(["PLB-008", "PLB-013"] as const).map((itemId) => (
                <label key={itemId}>
                  <input
                    type="checkbox"
                    checked={state.existingPlumbingPoints[room.id]?.includes(itemId) ?? false}
                    onChange={(event) => dispatch({ type: "plumbing/existing-point", scopeId: room.id, itemId, exists: event.target.checked })}
                  />
                  <span>{itemId === "PLB-008" ? copy.work.existingKitchenPoint : copy.work.existingBathtubPoint}</span>
                </label>
              ))}
            </div>
          ) : null}
        </section>
      ))}
      {projectItems.length ? (
        <fieldset className={styles.projectWork} aria-label={copy.work.projectElectrical}>
          <legend>{copy.work.projectElectrical}</legend>
          {projectItems.map((item) => (
            <WorkItem key={item.id} item={item} scopeId="project" state={state} locale={locale} copy={copy} dispatch={dispatch} />
          ))}
        </fieldset>
      ) : null}
    </div>
  );
}
