import type { Capabilities } from "@wellkin/client";
import {
  convertible,
  Dimension,
  dimensionOf,
  type QuantityDisplay,
  quantityDisplay,
  scaleBoundsOf,
} from "@wellkin/core";

export type Goal = Capabilities["modules.goals.getGoal"]["output"];
export type Metric = Capabilities["core.metrics.list"]["output"]["items"][number];
export type Point = Capabilities["modules.goals.goalValues"]["output"][number];
/** A metric as the New goal form offers it: with its latest value and active goal, if any. */
export type GoalMetric = Metric & { latest: Point | null; activeGoalId: string | null };
export type Prefs = Pick<
  Capabilities["core.prefs.get"]["output"],
  "unitSystem" | "timeZone" | "dateFormat" | "timeFormat"
>;

/**
 * How a user sees `goal`'s values. While no module offers the goal's metric (`metric` is null),
 * or offers it with values the target cannot be compared with (say, a quantity now a scale),
 * the target shows in the user's unit of the target's dimension, or as a whole number on its
 * scale (a target's unit is always one the units library knows).
 */
export function goalDisplay(
  goal: Pick<Goal, "target">,
  metric: Pick<Metric, "dimension" | "canonicalUnit" | "precision"> | null,
  prefs: Pick<Prefs, "unitSystem">,
): QuantityDisplay {
  const { unit } = goal.target;
  if (metric && convertible(unit, metric.canonicalUnit)) {
    return quantityDisplay(metric, prefs.unitSystem);
  }
  if (scaleBoundsOf(unit))
    return quantityDisplay({ dimension: null, canonicalUnit: unit }, prefs.unitSystem);
  const dimension = dimensionOf(unit) ?? Dimension.Percent;
  return quantityDisplay({ dimension, precision: {} }, prefs.unitSystem);
}

// The smallest y span, in display steps, so day-to-day noise is not drawn as a trend.
const MIN_SPAN_STEPS = 10;

/** The scale core's charts draw a goal's metric values on; a scale metric's is fixed to its bounds. */
export function chartScale(display: QuantityDisplay) {
  return {
    unit: display.unit,
    step: display.step,
    minSpan: { value: display.step * MIN_SPAN_STEPS, unit: display.unit },
    bounds: display.bounds ?? undefined,
  };
}
