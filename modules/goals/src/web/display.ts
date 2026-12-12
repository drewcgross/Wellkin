import type { Capabilities } from "@wellkin/client";
import {
  convertQuantity,
  Dimension,
  dimensionOf,
  displayUnit,
  formatQuantity,
  type Quantity,
  type UnitSystem,
  unitSymbol,
} from "@wellkin/core";

export type Goal = Capabilities["modules.goals.getGoal"]["output"];
export type GoalMetric = Capabilities["modules.goals.listGoalMetrics"]["output"]["items"][number];
export type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

/** How a user with `unitSystem` sees and enters a metric: its unit, display step and symbol. */
export function metricDisplay(
  metric: Pick<GoalMetric, "dimension" | "precision">,
  unitSystem: UnitSystem,
) {
  const unit = displayUnit(metric.dimension, unitSystem);
  const step = metric.precision[unit] ?? 0.1;
  return {
    unit,
    step,
    symbol: unitSymbol(unit),
    /** A canonical-unit quantity from the API, in the user's unit, without rounding. */
    convert: (quantity: Quantity) => convertQuantity(quantity, unit).value,
    /** A canonical-unit quantity from the API, for display in the user's unit. */
    format: (quantity: Quantity) => formatQuantity(convertQuantity(quantity, unit), step),
  };
}
export type MetricDisplay = ReturnType<typeof metricDisplay>;

/**
 * How a user sees `goal`'s values. While no module offers the goal's metric (`metric` is null),
 * the target shows in the user's unit of the target's dimension (a target's unit is always one the
 * units library knows).
 */
export function goalDisplay(
  goal: Pick<Goal, "target">,
  metric: Pick<GoalMetric, "dimension" | "precision"> | null,
  prefs: Pick<Prefs, "unitSystem">,
): MetricDisplay {
  const dimension = metric?.dimension ?? dimensionOf(goal.target.unit) ?? Dimension.Percent;
  return metricDisplay({ dimension, precision: metric?.precision ?? {} }, prefs.unitSystem);
}

// The smallest y span, in display steps, so day-to-day noise is not drawn as a trend.
const MIN_SPAN_STEPS = 10;

/** The scale core's charts draw a goal's metric values on. */
export function chartScale(display: MetricDisplay) {
  return {
    unit: display.unit,
    step: display.step,
    minSpan: { value: display.step * MIN_SPAN_STEPS, unit: display.unit },
  };
}
