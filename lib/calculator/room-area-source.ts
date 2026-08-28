import { parseQuantity } from "./money";

function formatScaledQuantity(value: number): string {
  const whole = Math.floor(value / 1_000);
  const fraction = String(value % 1_000).padStart(3, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
}

export function automaticRoomArea(floorArea: string, multiplier: number): string {
  if (!floorArea) return "";
  try {
    return formatScaledQuantity(parseQuantity(floorArea) * multiplier);
  } catch {
    return "";
  }
}

export function inferRoomAreaSource(
  value: string,
  floorArea: string,
  multiplier: number,
  source?: "automatic" | "manual",
): "automatic" | "manual" {
  if (source === "automatic" || source === "manual") return source;
  if (!value) return "automatic";
  try {
    return parseQuantity(value) === parseQuantity(floorArea) * multiplier ? "automatic" : "manual";
  } catch {
    return "manual";
  }
}
