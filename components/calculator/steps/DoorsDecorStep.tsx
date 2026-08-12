import type { ComponentProps } from "react";
import { RoomWorkStep } from "./RoomWorkStep";

export function DoorsDecorStep(props: Omit<ComponentProps<typeof RoomWorkStep>, "categories">) {
  return <RoomWorkStep {...props} categories={["doors", "decor"]} />;
}
