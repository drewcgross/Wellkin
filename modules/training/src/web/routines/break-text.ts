import { formatTime, TimeKind, useText } from "@wellkin/core/web";
import { spanOf, unbroken } from "./target-text.ts";
import type { TimeTarget } from "../../routine/targets.ts";

/** Reads a break's time in words ("1:30", "2–3 min"); empty when none is stated. */
export function useBreakText(): (time: TimeTarget | null) => string {
  const text = useText();
  return (time) => {
    const span = time && spanOf(time);
    return span === null ? "" : unbroken(formatTime(span, TimeKind.Recovery, text));
  };
}
