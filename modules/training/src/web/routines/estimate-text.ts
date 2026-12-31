import { convertQuantity, formatQuantity, type Quantity, roundToStep } from "@wellkin/core";
import { formatTime, TimeKind } from "@wellkin/core/web";
import { distanceDisplay } from "../../routine/distance-display.ts";
import { type Estimate, estimateOf } from "../../routine/estimates.ts";
import type { Targets } from "../../routine/targets.ts";
import { HOUR_MS } from "../../vocabulary/performance-fields.ts";
import { numberOf, rangeOf, sayOf, type TargetContext, unbroken } from "./target-text.ts";

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MINUTES = 60;

/** The estimate of what `targets` leave out ("Estimated duration: 6:00–6:30"), or null for none. */
export function estimateText(targets: Targets, context: TargetContext): string | null {
  const estimate = estimateOf(targets);
  if (estimate === null) return null;
  const value =
    estimate.field === "duration"
      ? durationText(estimate, context)
      : distanceText(estimate, context);
  return sayOf(context)({
    key: `modules.training.routines.estimate.${estimate.field}`,
    values: { value: unbroken(value) },
  });
}

/** As the targets' times read, but from an hour up in hours and minutes (`COPY_VOICE.md`). */
function durationText(
  { low, high }: Extract<Estimate, { field: "duration" }>,
  context: TargetContext,
): string {
  if (high.value >= HOUR_MS) {
    return rangeOf(hoursText(low.value, context), hoursText(high.value, context), context);
  }
  const from = wholeSeconds(low);
  const to = wholeSeconds(high);
  const time = from.value === to.value ? from : { low: from, high: to };
  return formatTime(time, TimeKind.Minutes, context.text);
}

const wholeSeconds = ({ value }: Quantity<"ms">): Quantity<"ms"> => ({
  value: roundToStep(value, SECOND_MS),
  unit: "ms",
});

/** A length of time in hours and minutes, to the nearest minute: "1 h 15 min". */
export function hoursText(ms: number, context: Pick<TargetContext, "text">): string {
  const say = sayOf(context);
  const total = Math.round(ms / MINUTE_MS);
  const hours = String(Math.floor(total / HOUR_MINUTES));
  const minutes = String(total % HOUR_MINUTES);
  if (hours === "0")
    return say({ key: "modules.training.routines.value.minutes", values: { minutes } });
  return minutes === "0"
    ? say({ key: "modules.training.routines.value.hours", values: { hours } })
    : say({ key: "modules.training.routines.value.hoursMinutes", values: { hours, minutes } });
}

/** To one decimal place, or a whole number of meters or yards. */
function distanceText(
  { low, high }: Extract<Estimate, { field: "distance" }>,
  context: TargetContext,
): string {
  const { unit } = distanceDisplay(context, context);
  const step = unit === "m" || unit === "yd" ? 1 : 0.1;
  const [least = "", most = ""] = [low, high].map((end) =>
    formatQuantity(convertQuantity(end, unit), step),
  );
  // "2.0–2.7 km": the unit once, after the higher end.
  return least === most ? most : rangeOf(numberOf(least), most, context);
}
