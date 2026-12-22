import type { UnitSystem } from "../user/user.ts";
import { convertQuantity, dimensionOf, type Quantity } from "./convert.ts";
import type { Dimension, Unit } from "./dimension.ts";
import { displayUnit, formatQuantity, quantityParts, unitSymbol } from "./format.ts";
import { type ScaleBounds, scaleBoundsOf, scaleUnit, type ValueUnit } from "./scale.ts";

/**
 * What a measurement or metric declares about display: a quantity's dimension and step per unit, or,
 * with no dimension, a bounded scale's unit (`scale:<min>-<max>`), whose values are whole numbers.
 * A quantity names the unit it is shown in per unit system with `displayUnits` (a distance in km or
 * mi, or in m or yd); without them it is shown in its dimension's usual unit (`displayUnit`).
 */
export type DisplaySpec =
  | {
      dimension: Dimension;
      precision: Readonly<Partial<Record<Unit, number>>>;
      displayUnits?: Readonly<Record<UnitSystem, Unit>>;
    }
  | { dimension: null; canonicalUnit: string };

/**
 * How a user with `unitSystem` sees and enters a measurement or metric: its unit, display step and
 * symbol, and conversions of canonical-unit quantities from the API into that unit. A scale is
 * shown in its own unit, a step of 1, with its `bounds`; a quantity has no bounds.
 */
export function quantityDisplay(spec: DisplaySpec, unitSystem: UnitSystem) {
  const { unit, step, bounds } = shownIn(spec, unitSystem);
  return {
    unit,
    step,
    symbol: unitSymbol(unit),
    bounds,
    /** A canonical-unit quantity from the API, in the user's unit, without rounding. */
    convert: (quantity: Quantity) => convertQuantity(quantity, unit).value,
    /** A canonical-unit quantity from the API, for display in the user's unit. */
    format: (quantity: Quantity) => formatQuantity(convertQuantity(quantity, unit), step),
    /** As `format`, split into the number and the unit, to set them apart. */
    parts: (quantity: Quantity) => quantityParts(convertQuantity(quantity, unit), step),
  };
}
export type QuantityDisplay = ReturnType<typeof quantityDisplay>;

function shownIn(
  spec: DisplaySpec,
  unitSystem: UnitSystem,
): { unit: ValueUnit; step: number; bounds: ScaleBounds | null } {
  if (spec.dimension === null) {
    const bounds = scaleBoundsOf(spec.canonicalUnit);
    if (!bounds)
      throw new Error(`${spec.canonicalUnit} is neither a dimension's unit nor a scale's`);
    return { unit: scaleUnit(bounds), step: 1, bounds };
  }
  const unit = spec.displayUnits?.[unitSystem] ?? displayUnit(spec.dimension, unitSystem);
  if (dimensionOf(unit) !== spec.dimension)
    throw new Error(`${unit} is not a unit of ${spec.dimension}`);
  // Every catalogue measurement declares a step for each unit it can be shown in.
  return { unit, step: spec.precision[unit] ?? 0.1, bounds: null };
}
