import type { ComponentProps } from "react";
import { RoomWorkStep } from "./RoomWorkStep";

export function ElectricalStep(props: Omit<ComponentProps<typeof RoomWorkStep>, "categories" | "includeProjectElectrical">) {
  return <RoomWorkStep {...props} categories={["electrical"]} includeProjectElectrical />;
}
