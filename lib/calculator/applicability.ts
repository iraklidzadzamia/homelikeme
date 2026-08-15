import type { EstimateRoom } from "./snapshot";

const KITCHEN_ONLY_ITEM_IDS = new Set(["PLB-012"]);

export function isWorkItemAvailableForRoom(
  itemId: string,
  room: Pick<EstimateRoom, "type"> | undefined,
): boolean {
  if (KITCHEN_ONLY_ITEM_IDS.has(itemId)) return room?.type === "kitchen";
  return true;
}

export function removeUnavailableRoomSelections<T extends { scopeId: string; itemId: string }>(
  selections: readonly T[],
  rooms: readonly Pick<EstimateRoom, "id" | "type">[],
): readonly T[] {
  const roomsById = new Map(rooms.map((room) => [room.id, room]));
  return selections.filter((selection) => isWorkItemAvailableForRoom(selection.itemId, roomsById.get(selection.scopeId)));
}
