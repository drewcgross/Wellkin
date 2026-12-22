import { type DefaultDisplayUnitOf, Dimension, type UnitOf } from "@wellkin/core";
import type { Limits } from "./catalogue.ts";

/** What a quantity measurement of one dimension is stored, shown and checked with. */
export interface QuantitySpec<D extends Dimension> {
  dimension: D;
  /** What its readings are stored in: the dimension's canonical unit, as for standard measurements. */
  canonicalUnit: UnitOf<D>;
  precision: Readonly<Record<DefaultDisplayUnitOf<D>, number>>;
  /** The plausible range of a value, in the canonical unit. */
  limits: Limits;
  minChartSpan: number;
}

/**
 * The dimensions a custom quantity measurement can have: every dimension but those of the derived
 * measurements (body mass index and ratio), whose values are only ever calculated.
 */
export const CUSTOM_DIMENSIONS = [
  Dimension.Mass,
  Dimension.Length,
  Dimension.Percent,
  Dimension.HeartRate,
  Dimension.Pressure,
  Dimension.Time,
  Dimension.RespiratoryRate,
  Dimension.Temperature,
  Dimension.Count,
] as const satisfies readonly Dimension[];
export type CustomDimension = (typeof CUSTOM_DIMENSIONS)[number];

export const isCustomDimension = (dimension: Dimension): dimension is CustomDimension =>
  CUSTOM_DIMENSIONS.some((custom) => custom === dimension);

type CustomQuantities = { [D in CustomDimension]: QuantitySpec<D> };

/**
 * Every dimension a custom quantity measurement can have, a unitless count among them. Precision and
 * chart spans follow the standard measurements of the same dimension. Limits are broad sanity bounds:
 * they reject only values no measurement of the dimension could take, never unusual ones. Users
 * cannot set limits.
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
    // A count is of whole things, so its values are whole numbers (core's `isWholeUnit`).
    precision: { count: 1 },
    // Never negative; the upper bound only rejects the absurd.
    limits: { min: 0, max: 1_000_000_000 },
    minChartSpan: 5,
  },
};

/** A quantity spec of any dimension, its precision keyed by that dimension's units. */
export type AnyQuantitySpec = CustomQuantities[CustomDimension];

/** How a custom quantity measurement of `dimension` is stored, shown and checked. */
export const customQuantity = (dimension: CustomDimension): AnyQuantitySpec =>
  CUSTOM_QUANTITIES[dimension];
