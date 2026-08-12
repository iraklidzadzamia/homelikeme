import type { Dispatch } from "react";

import type { CalculatorCopy } from "../../../lib/calculator/copy";
import type { CalculatorAction, CalculatorState } from "../../../lib/calculator/state";
import styles from "../calculator.module.css";
import { validateProjectRoomArea } from "../../../lib/calculator/validation";

function roomId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `room-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function RoomsStep({
  state,
  copy,
  dispatch,
}: {
  state: CalculatorState;
  copy: CalculatorCopy;
  dispatch: Dispatch<CalculatorAction>;
}) {
  const areaValidation = validateProjectRoomArea({ projectArea: state.project.area, roomAreas: state.rooms.map((room) => room.floorArea) });
  const showAreaWarning = areaValidation.valid && areaValidation.warning === "project_room_area_mismatch";
  return (
    <div className={styles.stepBody}>
      <button
        className={styles.addButton}
        type="button"
        onClick={() => dispatch({ type: "room/add", roomId: roomId(), name: `${copy.rooms.defaultName} ${state.rooms.length + 1}` })}
      >
        {copy.rooms.add}
      </button>
      {showAreaWarning ? <p className={styles.warning} role="status">{copy.warnings.areaMismatch}</p> : null}
      <div className={styles.roomList}>
        {state.rooms.map((room, index) => {
          const prefix = `room-${room.id}`;
          return (
            <article className={styles.roomCard} key={room.id}>
              <div className={styles.roomHead}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <button type="button" onClick={() => dispatch({ type: "room/remove", roomId: room.id })}>
                  {copy.rooms.remove}
                </button>
              </div>
              <div className={styles.roomFields}>
                <label className={styles.field} htmlFor={`${prefix}-name`}>
                  <span>{copy.rooms.name}</span>
                  <input id={`${prefix}-name`} value={room.name} onChange={(event) => dispatch({ type: "room/set", roomId: room.id, field: "name", value: event.target.value })} />
                </label>
                <label className={styles.field} htmlFor={`${prefix}-type`}>
                  <span>{copy.rooms.type}</span>
                  <select id={`${prefix}-type`} value={room.type} onChange={(event) => dispatch({ type: "room/set", roomId: room.id, field: "type", value: event.target.value })}>
                    <option value="living">{copy.rooms.living}</option>
                    <option value="bedroom">{copy.rooms.bedroom}</option>
                    <option value="kitchen">{copy.rooms.kitchen}</option>
                    <option value="bathroom">{copy.rooms.bathroom}</option>
                    <option value="other">{copy.rooms.other}</option>
                  </select>
                </label>
                {(["floorArea", "wallArea", "ceilingArea", "perimeter"] as const).map((field) => (
                  <label className={styles.field} htmlFor={`${prefix}-${field}`} key={field}>
                    <span>{copy.rooms[field]}</span>
                    <input
                      id={`${prefix}-${field}`}
                      type="number"
                      min="0"
                      step="0.1"
                      inputMode="decimal"
                      value={room[field]}
                      onChange={(event) => dispatch({ type: "room/set", roomId: room.id, field, value: event.target.value })}
                    />
                  </label>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
