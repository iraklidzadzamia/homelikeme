import type { ComponentProps } from "react";
import { RoomWorkStep } from "./RoomWorkStep";

export function CeilingsStep(props: Omit<ComponentProps<typeof RoomWorkStep>, "categories">) {
  return <RoomWorkStep {...props} categories={["ceiling"]} />;
}
