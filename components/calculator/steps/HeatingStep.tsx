import type { Dispatch } from "react";

import { getSelectableCatalog } from "../../../lib/calculator/catalog";
import type { CalculatorCopy } from "../../../lib/calculator/copy";
import { deriveHeatingSelection, isTowelRailItemId, type HeatingItemId } from "../../../lib/calculator/heating";
import { calculateGelLine, formatGel, parseQuantity } from "../../../lib/calculator/money";
import { formatRoomDisplayName } from "../../../lib/calculator/rooms";
import type { CalculatorAction, CalculatorState } from "../../../lib/calculator/state";
import type { CalculatorLocale } from "../../../lib/calculator/types";
import styles from "../calculator.module.css";

function roomHasPositiveArea(area: string): boolean {
  try {
    return parseQuantity(area) > 0;
  } catch {
    return false;
  }
}

function itemName(item: ReturnType<typeof getSelectableCatalog>[number], locale: CalculatorLocale): string {
  return `${item.label[locale]} — ${item.variant[locale]}`;
}

function errorMessage(error: unknown, copy: CalculatorCopy): string {
  if (error instanceof Error && error.message === "invalid_towel_quantity") {
    return copy.heating.invalidTowelQuantity;
  }
  return error instanceof Error && error.message === "room_area_required"
    ? copy.heating.roomAreaRequired
    : copy.heating.invalidHeatedArea;
}

export function HeatingStep({
  state,
  locale,
  copy,
  dispatch,
}: {
  state: CalculatorState;
  locale: CalculatorLocale;
  copy: CalculatorCopy;
  dispatch: Dispatch<CalculatorAction>;
}) {
  const items = getSelectableCatalog("heating");
  if (state.rooms.length === 0) return <p className={styles.emptyState}>{copy.work.noRooms}</p>;

  return (
    <div className={styles.stepBody}>
      <p className={styles.heatingIntro}>{copy.heating.selectMultiple}</p>
      <aside className={styles.heatingNote}>{copy.heating.boilerNote}</aside>

      {state.rooms.map((room) => {
        const displayName = formatRoomDisplayName(state.rooms, room.id, locale);
        const hasArea = roomHasPositiveArea(room.floorArea);
        const roomSelections = state.selections.filter(
          (selection) => selection.scopeId === room.id && selection.itemId.startsWith("HT-"),
        );
        const roomItems = items.filter((item) => room.isWetRoom || !isTowelRailItemId(item.id));

        return (
          <section className={styles.heatingRoom} key={room.id}>
            <div className={styles.heatingRoomHead}>
              <h3>{displayName}</h3>
              <span>{room.floorArea ? `${room.floorArea} m²` : copy.heating.roomAreaRequired}</span>
            </div>

            {!roomSelections.length ? <p className={styles.heatingEmpty}>{copy.heating.noHeating}</p> : null}

            {roomItems.map((item) => {
              const itemId = item.id as HeatingItemId;
              const selection = roomSelections.find((line) => line.itemId === itemId);
              const name = itemName(item, locale);
              const inputId = `heating-${room.id.replace(/[^a-zA-Z0-9_-]/g, "-")}-${itemId}`;
              let derived: ReturnType<typeof deriveHeatingSelection> | undefined;
              let error = "";

              if (selection) {
                try {
                  derived = deriveHeatingSelection(
                    itemId,
                    room.floorArea,
                    itemId === "HT-006" || isTowelRailItemId(itemId) ? selection.quantity : undefined,
                  );
                } catch (reason) {
                  error = errorMessage(reason, copy);
                }
              }

              const total = derived
                ? calculateGelLine({ unitPriceGel: item.price, quantity: derived.quantity })
                : undefined;
              const requiresArea = itemId !== "HT-001" && !isTowelRailItemId(itemId);

              return (
                <div className={styles.heatingItem} data-selected={selection ? true : undefined} key={itemId}>
                  <label className={styles.workChoice}>
                    <input
                      type="checkbox"
                      aria-label={name}
                      checked={Boolean(selection)}
                      disabled={!selection && requiresArea && !hasArea}
                      onChange={(event) => dispatch({ type: "heating/toggle", roomId: room.id, itemId, selected: event.target.checked })}
                    />
                    <span>
                      <strong>{name}</strong>
                      <small>{item.price} {item.currency} / {copy.work.units[item.unit]}</small>
                    </span>
                  </label>

                  {selection && derived?.meta.kind === "sections" ? (
                    <div className={styles.heatingCalculation} aria-live="polite">
                      <span>{copy.heating.sectionsRequired.replace("{count}", String(derived.requiredSections))}</span>
                      <strong>{formatGel(total ?? 0, locale)}</strong>
                    </div>
                  ) : null}

                  {selection && itemId === "HT-001" && total !== undefined ? (
                    <div className={styles.heatingCalculation}><strong>{formatGel(total, locale)}</strong></div>
                  ) : null}

                  {selection && itemId === "HT-006" ? (
                    <div className={styles.heatedAreaField}>
                      <label htmlFor={`${inputId}-area`}>
                        <span>{copy.heating.heatedArea}</span>
                        <input
                          id={`${inputId}-area`}
                          aria-label={`${displayName} — ${copy.heating.heatedArea}`}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={`${inputId}-help${error ? ` ${inputId}-error` : ""}`}
                          type="number"
                          min="0"
                          max={room.floorArea || undefined}
                          step="0.1"
                          inputMode="decimal"
                          value={selection.quantity}
                          onChange={(event) => dispatch({ type: "heating/set-area", roomId: room.id, quantity: event.target.value })}
                        />
                      </label>
                      <small id={`${inputId}-help`}>{copy.heating.heatedAreaHelp}</small>
                      {error ? <p className={styles.fieldError} id={`${inputId}-error`} role="alert" tabIndex={-1}>{error}</p> : null}
                      {total !== undefined ? <strong>{formatGel(total, locale)}</strong> : null}
                    </div>
                  ) : null}

                  {selection && isTowelRailItemId(itemId) ? (
                    <div className={styles.heatedAreaField}>
                      <label htmlFor={`${inputId}-quantity`}>
                        <span>{copy.work.quantity}</span>
                        <input
                          id={`${inputId}-quantity`}
                          aria-label={`${displayName} — ${name}, ${copy.work.quantity}`}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `${inputId}-error` : undefined}
                          type="number"
                          min="1"
                          step="1"
                          inputMode="numeric"
                          value={selection.quantity}
                          onChange={(event) => dispatch({
                            type: "heating/set-towel-quantity",
                            roomId: room.id,
                            itemId,
                            quantity: event.target.value,
                          })}
                        />
                      </label>
                      {error ? <p className={styles.fieldError} id={`${inputId}-error`} role="alert" tabIndex={-1}>{error}</p> : null}
                      {total !== undefined ? <strong>{formatGel(total, locale)}</strong> : null}
                    </div>
                  ) : null}

                  {selection && error && itemId !== "HT-006" && !isTowelRailItemId(itemId) ? (
                    <p className={styles.fieldError} id={`${inputId}-error`} role="alert" tabIndex={-1}>{error}</p>
                  ) : null}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
