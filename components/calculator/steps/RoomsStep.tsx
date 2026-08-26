import { useState, type Dispatch } from "react";

import type { CalculatorCopy } from "../../../lib/calculator/copy";
import { formatRoomDisplayName, ROOM_TYPES, roomHasData } from "../../../lib/calculator/rooms";
import type { CalculatorAction, CalculatorState } from "../../../lib/calculator/state";
import type { CalculatorLocale, RoomType } from "../../../lib/calculator/types";
import { validateProjectRoomArea } from "../../../lib/calculator/validation";
import styles from "../calculator.module.css";

function roomId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `room-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function RoomsStep({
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
  const [expandedRoomId, setExpandedRoomId] = useState<string | null>(null);
  const areaValidation = validateProjectRoomArea({ projectArea: state.project.area, roomAreas: state.rooms.map((room) => room.floorArea) });
  const showAreaWarning = areaValidation.valid && areaValidation.warning === "project_room_area_mismatch";

  const addRoom = (roomType: RoomType) => {
    dispatch({ type: "room/add", roomId: roomId(), roomType });
  };

  const removeRoom = (targetId: string) => {
    if (roomHasData(state, targetId) && !window.confirm(copy.rooms.deleteWarning)) return;
    dispatch({ type: "room/remove", roomId: targetId });
    if (expandedRoomId === targetId) setExpandedRoomId(null);
  };

  return (
    <div className={styles.stepBody}>
      <section className={styles.roomManager} aria-labelledby="room-manager-title">
        <h3 id="room-manager-title">{copy.rooms.setupTitle}</h3>
        <div className={styles.roomTypeGrid}>
          {ROOM_TYPES.map((type) => {
            const label = copy.rooms[type];
            const matching = state.rooms.filter((room) => room.type === type);
            const last = matching.at(-1);
            return (
              <div className={styles.roomTypeControl} key={type}>
                <span>{label}</span>
                <strong aria-label={`${label}: ${matching.length}`}>{matching.length}</strong>
                <button
                  type="button"
                  aria-label={`${copy.rooms.remove} one: ${label}`}
                  disabled={!last}
                  onClick={() => last && removeRoom(last.id)}
                >
                  −
                </button>
                <button type="button" aria-label={`${copy.rooms.add}: ${label}`} onClick={() => addRoom(type)}>
                  +
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {showAreaWarning ? <p className={styles.warning} role="status">{copy.warnings.areaMismatch}</p> : null}

      <div className={styles.roomList}>
        {state.rooms.map((room, index) => {
          const displayName = formatRoomDisplayName(state.rooms, room.id, locale);
          const prefix = `room-${room.id}`;
          const expanded = expandedRoomId === room.id;
          return (
            <article className={styles.roomCard} key={room.id}>
              <div className={styles.roomSummary}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div className={styles.roomIdentity}>
                  <h3>{displayName}</h3>
                </div>
                <label className={styles.roomAreaInline} htmlFor={`${prefix}-area`}>
                  <span>{copy.rooms.area}</span>
                  <span className={styles.roomAreaControl}>
                    <input
                      id={`${prefix}-area`}
                      aria-label={`${displayName} — ${copy.rooms.area}`}
                      type="number"
                      min="0"
                      step="0.1"
                      inputMode="decimal"
                      value={room.floorArea}
                      onChange={(event) => dispatch({ type: "room/set", roomId: room.id, field: "floorArea", value: event.target.value })}
                    />
                    <small>m²</small>
                  </span>
                </label>
                <button
                  className={styles.roomDetailsButton}
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={`${prefix}-editor`}
                  onClick={() => setExpandedRoomId(expanded ? null : room.id)}
                >
                  <span className={styles.visuallyHidden}>{copy.rooms.details}: {displayName}</span>
                  <span aria-hidden="true">{expanded ? copy.rooms.close : copy.rooms.details}</span>
                </button>
                <button className={styles.roomRemoveButton} type="button" onClick={() => removeRoom(room.id)}>
                  <span className={styles.visuallyHidden}>{copy.rooms.remove}: {displayName}</span>
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              {expanded ? (
                <div className={styles.roomEditor} id={`${prefix}-editor`}>
                  <label className={styles.field} htmlFor={`${prefix}-type`}>
                    <span>{copy.rooms.type}</span>
                    <select
                      id={`${prefix}-type`}
                      aria-label={`${displayName} — ${copy.rooms.type}`}
                      value={room.type}
                      onChange={(event) => dispatch({ type: "room/set", roomId: room.id, field: "type", value: event.target.value })}
                    >
                      {ROOM_TYPES.map((type) => <option value={type} key={type}>{copy.rooms[type]}</option>)}
                    </select>
                  </label>

                  {room.type === "other" ? (
                    <>
                      <label className={styles.field} htmlFor={`${prefix}-name`}>
                        <span>{copy.rooms.name}</span>
                        <input
                          id={`${prefix}-name`}
                          aria-label={`${displayName} — ${copy.rooms.name}`}
                          value={room.name}
                          onChange={(event) => dispatch({ type: "room/set", roomId: room.id, field: "name", value: event.target.value })}
                        />
                      </label>
                      <label className={styles.wetRoomToggle} htmlFor={`${prefix}-wet-room`}>
                        <input
                          id={`${prefix}-wet-room`}
                          type="checkbox"
                          checked={room.isWetRoom}
                          onChange={(event) => dispatch({ type: "room/set", roomId: room.id, field: "isWetRoom", value: event.target.checked })}
                        />
                        <span>{copy.rooms.wetRoom}</span>
                      </label>
                    </>
                  ) : null}

                  {(["wallArea", "ceilingArea", "perimeter"] as const).map((field) => (
                    <label className={styles.field} htmlFor={`${prefix}-${field}`} key={field}>
                      <span>{copy.rooms[field]}</span>
                      <input
                        id={`${prefix}-${field}`}
                        aria-label={`${displayName} — ${copy.rooms[field]}`}
                        type="number"
                        min="0"
                        step="0.1"
                        inputMode="decimal"
                        aria-describedby={field === "wallArea" ? `${prefix}-wall-area-help` : undefined}
                        value={room[field]}
                        onChange={(event) => dispatch({ type: "room/set", roomId: room.id, field, value: event.target.value })}
                      />
                      {field === "wallArea" ? (
                        <small className={styles.wallAreaHelp} id={`${prefix}-wall-area-help`}>{copy.rooms.wallAreaHelp}</small>
                      ) : null}
                      {(field === "wallArea" && room.wallAreaSource === "manual") ||
                      (field === "ceilingArea" && room.ceilingAreaSource === "manual") ? (
                        <button
                          className={styles.roomAreaReset}
                          type="button"
                          onClick={() => dispatch({ type: "room/reset-area", roomId: room.id, field })}
                        >
                          {copy.work.resetAutomatic}
                        </button>
                      ) : null}
                    </label>
                  ))}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
