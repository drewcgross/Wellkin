import type { Capabilities } from "@wellkin/client";
import {
  convertQuantity,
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
