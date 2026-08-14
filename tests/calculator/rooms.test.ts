import { describe, expect, it } from "vitest";

import { formatRoomDisplayName } from "../../lib/calculator/rooms";

const room = (id: string, type: string, name = "") => ({
  id,
  type,
  name,
  floorArea: "",
  wallArea: "",
  ceilingArea: "",
  perimeter: "",
});

describe("room display names", () => {
  it("uses an unnumbered localized type name for one room", () => {
    const rooms = [room("living-1", "living")];
    expect(formatRoomDisplayName(rooms, "living-1", "ka")).toBe("მისაღები");
    expect(formatRoomDisplayName(rooms, "living-1", "en")).toBe("Living room");
  });

  it("numbers duplicate standard room types in stable list order", () => {
    const rooms = [room("bed-1", "bedroom"), room("bed-2", "bedroom")];
    expect(formatRoomDisplayName(rooms, "bed-1", "en")).toBe("Bedroom 1");
    expect(formatRoomDisplayName(rooms, "bed-2", "en")).toBe("Bedroom 2");
  });

  it("uses the exact custom Other name and a legacy fallback", () => {
    const rooms = [room("office", "other", "Office"), room("legacy", "library", "Library")];
    expect(formatRoomDisplayName(rooms, "office", "en")).toBe("Office");
    expect(formatRoomDisplayName(rooms, "legacy", "en")).toBe("Library");
  });
});
