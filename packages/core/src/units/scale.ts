import type { Unit } from "./dimension.ts";

// Bounded scales (spec #51): whole numbers from `min` to `max` inclusive (pain, 0–10). A scale's
// values have no dimension; their unit names the bounds, so values on different scales never
// compare or convert.

export interface ScaleBounds {
  min: number;
  max: number;
}

/** The unit of a value on a bounded scale, e.g. `scale:0-10`. */
export type ScaleUnit = `scale:${number}-${number}`;

/** Any unit a value carries: a unit of a dimension, or a scale's. */
export type ValueUnit = Unit | ScaleUnit;

const SCALE_UNIT = /^scale:(-?\d+)-(-?\d+)$/;

/**
 * The unit of a scale's values. It names the bounds, so a scale whose bounds change is a
 * different unit, and a value held in the old one (a goal's target) no longer matches.
 */
export function scaleUnit({ min, max }: ScaleBounds): ScaleUnit {
  return `scale:${min}-${max}`;
}

/** The bounds `unit` names, or `undefined` when it is not a scale's unit. */
export function scaleBoundsOf(unit: string): ScaleBounds | undefined {
  const match = SCALE_UNIT.exec(unit);
  if (!match) return undefined;
  const min = Number(match[1]);
  const max = Number(match[2]);
  return Number.isSafeInteger(min) && Number.isSafeInteger(max) && min < max
    ? { min, max }
    : undefined;
}

export function isScaleUnit(unit: string): unit is ScaleUnit {
  return scaleBoundsOf(unit) !== undefined;
}
