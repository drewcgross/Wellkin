// A pace as a time field takes it: the time its distance takes, in the colon form.
import type { RenderText } from "../../text/translator.ts";
import type { PaceDisplay, PaceDistance, PaceValue } from "../../units/pace.ts";
import { spokenTime } from "./spoken-time.ts";
import {
  formatTime,
  isTimeRange,
  seconds,
  TimeKind,
  type TimeValue,
  wholeSeconds,
} from "./time.ts";

/**
 * A stored pace as the time `display`'s distance takes, in whole seconds: for display only, never
 * to store. A range whose ends round to the same second is a single time.
 */
export function paceAsTime(value: PaceValue | null, display: PaceDisplay): TimeValue | null {
  if (value === null) return null;
  if (!("low" in value)) return seconds(wholeSeconds(display.timeOf(value)));
  const low = seconds(wholeSeconds(display.timeOf(value.low)));
  const high = seconds(wholeSeconds(display.timeOf(value.high)));
  return low.value === high.value ? low : { low, high };
}

/** The pace to store for a time entered as `display` shows it. */
export function paceFromTime(time: TimeValue | null, display: PaceDisplay): PaceValue | null {
  if (time === null) return null;
  if (!isTimeRange(time)) return display.paceOf(time);
  return { low: display.paceOf(time.low), high: display.paceOf(time.high) };
}

/** A pace in text, with its unit: `6:00 min/km`, `5:30–6:00 min/km`. Empty is `""`. */
export function formatPace(
  value: PaceValue | null,
  display: PaceDisplay,
  text: RenderText,
): string {
  const time = paceAsTime(value, display);
  if (time === null) return "";
  return text({
    key: "core.pace.withUnit",
    values: { pace: formatTime(time, TimeKind.Pace, text), unit: display.symbol },
  });
}

const SPOKEN_PER = {
  km: "core.pace.spoken.kilometers",
  mi: "core.pace.spoken.miles",
  m: "core.pace.spoken.meters",
  yd: "core.pace.spoken.yards",
} as const satisfies Record<PaceDistance["unit"], string>;

/** A pace in words, for screen readers: "5 minutes 30 seconds to 6 minutes per kilometer". */
export function spokenPace(
  value: PaceValue | null,
  display: PaceDisplay,
  text: RenderText,
): string {
  const time = paceAsTime(value, display);
  if (time === null) return "";
  const { unit, value: distance } = display.distance;
  return text({ key: SPOKEN_PER[unit], values: { time: spokenTime(time, text), distance } });
}
