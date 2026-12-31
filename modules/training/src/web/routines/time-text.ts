import { formatTime, TimeKind } from "@wellkin/core/web";
import { type RoutineTime, shownTime } from "../../routine/time-estimate.ts";
import { hoursText } from "./estimate-text.ts";
import { rangeOf, sayOf, type TargetContext, unbroken } from "./target-text.ts";

const HOUR_MINUTES = 60;
const MINUTE_MS = 60_000;

/**
 * A routine's time: "About 35 min", "35–45 min" or "0:45" where its steps set it, or that there is
 * no estimate. Past an hour an estimate reads in hours and minutes; set times read as targets do
 * (`COPY_VOICE.md`, Lengths of time).
 */
export function timeText(time: RoutineTime | null, context: Pick<TargetContext, "text">): string {
  const say = sayOf(context);
  if (time === null) return say({ key: "modules.training.routines.time.none" });
  if (!time.estimated) {
    const set = time.low.value === time.high.value ? time.low : time;
    return unbroken(formatTime(set, TimeKind.Minutes, context.text));
  }
  const { low, high } = shownTime(time);
  const inMinutes = high < HOUR_MINUTES || (high === HOUR_MINUTES && low < high);
  const value = unbroken(
    inMinutes
      ? say({
          key: "modules.training.routines.value.minutes",
          values: { minutes: rangeOf(String(low), String(high), context) },
        })
      : rangeOf(hoursText(low * MINUTE_MS, context), hoursText(high * MINUTE_MS, context), context),
  );
  return say({ key: "modules.training.routines.time.about", values: { time: value } });
}
