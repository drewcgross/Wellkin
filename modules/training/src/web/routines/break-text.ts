import { formatTime, TimeKind, useText } from "@wellkin/core/web";
import { unbroken } from "./target-text.ts";
import { TargetKind, type TimeTarget } from "../../routine/targets.ts";

/** Reads a break's time in words ("1:30", "2–3 min"); empty when none is stated. */
export function useBreakText(): (time: TimeTarget | null) => string {
  const text = useText();
  return (time) => {
    if (time === null) return "";
    const value = time.kind === TargetKind.Fixed ? time.value : { low: time.low, high: time.high };
    return unbroken(formatTime(value, TimeKind.Recovery, text));
  };
}
