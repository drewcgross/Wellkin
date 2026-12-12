import type { Capabilities } from "@wellkin/client";
import { Dimension, dimensionOf, type QuantityDisplay, quantityDisplay } from "@wellkin/core";

export type Goal = Capabilities["modules.goals.getGoal"]["output"];
export type GoalMetric = Capabilities["modules.goals.listGoalMetrics"]["output"]["items"][number];
export type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

/**
 * How a user sees `goal`'s values. While no module offers the goal's metric (`metric` is null),
 * the target shows in the user's unit of the target's dimension (a target's unit is always one the
 * units library knows).
 */
export function goalDisplay(
  goal: Pick<Goal, "target">,
  metric: Pick<GoalMetric, "dimension" | "precision"> | null,
  prefs: Pick<Prefs, "unitSystem">,
): QuantityDisplay {
  const dimension = metric?.dimension ?? dimensionOf(goal.target.unit) ?? Dimension.Percent;
  return quantityDisplay({ dimension, precision: metric?.precision ?? {} }, prefs.unitSystem);
}

// The smallest y span, in display steps, so day-to-day noise is not drawn as a trend.
const MIN_SPAN_STEPS = 10;

/** The scale core's charts draw a goal's metric values on. */
export function chartScale(display: QuantityDisplay) {
  return {
    unit: display.unit,
    step: display.step,
    minSpan: { value: display.step * MIN_SPAN_STEPS, unit: display.unit },
  };
}
