import { roundToStep } from "@wellkin/core";
import { type ChartPoint, type ChartScale, plotPoints, seriesFacts } from "@wellkin/core/web";

/**
 * What the measurement detail states about the readings in the chosen range: how many, the first,
 * lowest and highest, the latest, and the change from the first to the latest. Values are in the unit shown,
 * so a change in °F is a difference of °F. The change is `null` with a single reading: there is
 * nothing to compare. The whole summary is `null` for an empty range.
 */
export function rangeSummary(
  points: readonly ChartPoint[],
  { unit, step }: Pick<ChartScale, "unit" | "step">,
  timeZone: string,
) {
  const facts = seriesFacts(plotPoints(points, unit, timeZone));
  if (!facts) return null;
  const { first, lowest, highest, latest, count } = facts;
  // Rounded to the step shown, so the change agrees with the values it is the difference of.
  const difference = roundToStep(latest.value, step) - roundToStep(first.value, step);
  const change =
    count < 2
      ? null
      : {
          difference: roundToStep(difference, step) || 0,
          since: first.takenAt,
        };
  return { first, lowest, highest, latest, count, change };
}
