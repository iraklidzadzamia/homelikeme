import type { ComponentProps } from "react";
import { RoomWorkStep } from "./RoomWorkStep";

export function PlumbingStep(props: Omit<ComponentProps<typeof RoomWorkStep>, "categories">) {
  return <RoomWorkStep {...props} categories={["plumbing"]} />;
}
