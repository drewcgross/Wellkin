import type { ActionMenuItem } from "@wellkin/core/web";
import type { TrainingText } from "../../training-text.ts";

/** A menu item, left out when it isn't offered. */
export const offered = (
  isOffered: boolean,
  label: TrainingText,
  onSelect: () => void,
  more: Pick<ActionMenuItem, "destructive" | "movesFocus"> = {},
): ActionMenuItem[] => (isOffered ? [{ label, onSelect, ...more }] : []);
