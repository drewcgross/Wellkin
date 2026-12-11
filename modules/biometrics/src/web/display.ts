import {
  convertQuantity,
  displayUnit,
  formatQuantity,
  type Quantity,
  type UnitSystem,
  unitSymbol,
} from "@wellkin/core";
import type { Capabilities } from "@wellkin/client";

export type Measure = Capabilities["modules.biometrics.listMeasures"]["output"]["items"][number];
export type Reading = Capabilities["modules.biometrics.logReading"]["output"];

/** How a user with `unitSystem` sees and enters `measure`: its unit, display step and symbol. */
export function measureDisplay(measure: Measure, unitSystem: UnitSystem) {
  const unit = displayUnit(measure.dimension, unitSystem);
  // Every catalogue measure declares a step for each unit it can be shown in.
  const step = measure.precision[unit] ?? 0.1;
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
