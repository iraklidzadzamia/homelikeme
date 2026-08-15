import { CALCULATOR_COPY } from "./copy";
import type { EstimateRoom } from "./snapshot";
import type { CalculatorLocale, RoomType } from "./types";

export const ROOM_TYPES = ["living", "bedroom", "kitchen", "hall", "bathroom", "wc", "balcony", "storage", "other"] as const;

export function isRoomType(value: string): value is RoomType {
  return ROOM_TYPES.includes(value as RoomType);
}

export function defaultWetRoomClassification(type: RoomType): boolean {
  return type === "bathroom" || type === "wc";
}

export function formatRoomDisplayName(
  rooms: readonly EstimateRoom[],
  roomId: string,
  locale: CalculatorLocale,
): string {
  const selected = rooms.find((room) => room.id === roomId);
  if (!selected) return roomId;
  if (!isRoomType(selected.type)) return selected.name.trim() || roomId;
  if (selected.type === "other") return selected.name.trim() || CALCULATOR_COPY[locale].rooms.other;

  const siblings = rooms.filter((room) => room.type === selected.type);
  const label = CALCULATOR_COPY[locale].rooms[selected.type];
  if (siblings.length === 1) return label;
  return `${label} ${siblings.findIndex((room) => room.id === roomId) + 1}`;
}

export function roomHasData(
  state: {
    rooms: readonly EstimateRoom[];
    selections: readonly { scopeId: string }[];
    needsReview: readonly { scopeId: string }[];
    existingPlumbingPoints: Readonly<Record<string, readonly string[]>>;
  },
  roomId: string,
): boolean {
  const room = state.rooms.find((candidate) => candidate.id === roomId);
  if (!room) return false;
  if ([room.name, room.floorArea, room.wallArea, room.ceilingArea, room.perimeter].some((value) => value.trim() !== "")) {
    return true;
  }
  return state.selections.some((selection) => selection.scopeId === roomId)
    || state.needsReview.some((entry) => entry.scopeId === roomId)
    || (state.existingPlumbingPoints[roomId]?.length ?? 0) > 0;
}
