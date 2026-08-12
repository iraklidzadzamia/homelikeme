import type { ComponentProps } from "react";
import { RoomWorkStep } from "./RoomWorkStep";

export function SurfacesStep(props: Omit<ComponentProps<typeof RoomWorkStep>, "categories">) {
  return <RoomWorkStep {...props} categories={["flooring", "walls", "wet_zone", "skirting"]} />;
}
