import { Dimension, type UnitOf } from "@wellkin/core";
import type { Limits } from "./catalogue.ts";

/** What a quantity measure of one dimension is stored, shown and checked with. */
export interface QuantitySpec<D extends Dimension> {
  dimension: D;
  /** What its readings are stored in: the dimension's canonical unit, as for standard measures. */
  canonicalUnit: UnitOf<D>;
  precision: Readonly<Record<UnitOf<D>, number>>;
  /** The plausible range of a value, in the canonical unit. */
  limits: Limits;
  minChartSpan: number;
}

/**
 * The dimensions a custom quantity measure can have: all but those only derived measures have
 * (body mass index and ratios), which Wellkin calculates and a user cannot record directly.
 */
export type CustomDimension = Exclude<
  Dimension,
  typeof Dimension.BodyMassIndex | typeof Dimension.Ratio
>;

type CustomQuantities = { [D in CustomDimension]: QuantitySpec<D> };

/**
 * Every dimension a custom quantity measure can have, a unitless count among them. Precision and
 * chart spans follow the standard measures of the same dimension. Limits are broad sanity bounds
 * (spec #51 "Value types, units and validation"): they reject only values no measure of the
 * dimension could take, never unusual ones. Users cannot set limits.
 */
export const CUSTOM_QUANTITIES: CustomQuantities = {
  mass: {
    dimension: Dimension.Mass,
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: 0, max: 1000 },
    minChartSpan: 2,
  },
  length: {
    dimension: Dimension.Length,
    canonicalUnit: "cm",
    precision: { cm: 0.1, in: 0.25 },
    limits: { min: 0, max: 10_000 },
    minChartSpan: 2,
  },
  percent: {
    dimension: Dimension.Percent,
    canonicalUnit: "percent",
    precision: { percent: 0.1 },
    limits: { min: 0, max: 100 },
    minChartSpan: 1,
  },
  "heart-rate": {
    dimension: Dimension.HeartRate,
    canonicalUnit: "bpm",
    precision: { bpm: 1 },
    limits: { min: 0, max: 300 },
    minChartSpan: 5,
  },
  pressure: {
    dimension: Dimension.Pressure,
    canonicalUnit: "mmHg",
    precision: { mmHg: 1 },
    limits: { min: 0, max: 400 },
    minChartSpan: 10,
  },
  time: {
    dimension: Dimension.Time,
    canonicalUnit: "ms",
    precision: { ms: 1 },
    // A day.
    limits: { min: 0, max: 86_400_000 },
    minChartSpan: 10,
  },
  "respiratory-rate": {
    dimension: Dimension.RespiratoryRate,
    canonicalUnit: "breaths-per-min",
    precision: { "breaths-per-min": 0.1 },
    limits: { min: 0, max: 150 },
    minChartSpan: 2,
  },
  temperature: {
    dimension: Dimension.Temperature,
    canonicalUnit: "celsius",
    precision: { celsius: 0.1, fahrenheit: 0.1 },
    limits: { min: -50, max: 100 },
    minChartSpan: 1,
  },
  count: {
    dimension: Dimension.Count,
    canonicalUnit: "count",
    // A count is of whole things; a fractional value is stored as entered and shown rounded.
    precision: { count: 1 },
    // Never negative (spec #51); the upper bound only rejects the absurd.
    limits: { min: 0, max: 1_000_000_000 },
    minChartSpan: 5,
  },
};

/** Every custom dimension, in the order the measure form offers them. */
export const isCustomDimension = (dimension: string): dimension is CustomDimension =>
  Object.hasOwn(CUSTOM_QUANTITIES, dimension);

export const CUSTOM_DIMENSIONS: readonly CustomDimension[] =
  Object.keys(CUSTOM_QUANTITIES).filter(isCustomDimension);

/** A quantity spec of any custom dimension, its precision keyed by that dimension's units. */
export type AnyQuantitySpec = CustomQuantities[CustomDimension];

/** How a custom quantity measure of `dimension` is stored, shown and checked. */
export function customQuantity(dimension: Dimension): AnyQuantitySpec {
  if (!isCustomDimension(dimension)) {
    throw new Error(`No custom measure has the ${dimension} dimension`);
  }
  return CUSTOM_QUANTITIES[dimension];
}
