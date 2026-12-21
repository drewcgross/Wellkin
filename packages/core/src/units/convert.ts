import type { Dimension, Unit, UnitOf } from "./dimension.ts";
import { isScaleUnit, type ValueUnit } from "./scale.ts";

export type MassUnit = UnitOf<"mass">;

/** A dimensioned value. Capability outputs always carry the canonical unit. */
export interface Quantity<U extends string = string> {
  readonly value: number;
  readonly unit: U;
}

// Exact by definition (international avoirdupois pound and international yard, 1959).
const KILOGRAMS_PER_POUND = 0.45359237;
const CENTIMETRES_PER_INCH = 2.54;
const CENTIMETRES_PER_FOOT = 30.48;
const CENTIMETRES_PER_YARD = 91.44;
const CENTIMETRES_PER_MILE = 160_934.4;

/**
 * Each unit's dimension, and how a value in it maps to that dimension's base unit (kg, cm,
 * percent, °C, …): `base = (value - zero) * size / divisor`. A ratio and a zero point keep
 * offset units such as °F exact where possible: 1 °F step is exactly 5/9 °C, and 32 °F is 0 °C.
 */
interface UnitScale {
  dimension: Dimension;
  size: number;
  divisor?: number;
  zero?: number;
}

const UNITS: Record<Unit, UnitScale> = {
  kg: { dimension: "mass", size: 1 },
  lb: { dimension: "mass", size: KILOGRAMS_PER_POUND },
  cm: { dimension: "length", size: 1 },
  in: { dimension: "length", size: CENTIMETRES_PER_INCH },
  m: { dimension: "length", size: 100 },
  km: { dimension: "length", size: 100_000 },
  ft: { dimension: "length", size: CENTIMETRES_PER_FOOT },
  yd: { dimension: "length", size: CENTIMETRES_PER_YARD },
  mi: { dimension: "length", size: CENTIMETRES_PER_MILE },
  percent: { dimension: "percent", size: 1 },
  bpm: { dimension: "heart-rate", size: 1 },
  mmHg: { dimension: "pressure", size: 1 },
  ms: { dimension: "time", size: 1 },
  "breaths-per-min": { dimension: "respiratory-rate", size: 1 },
  celsius: { dimension: "temperature", size: 1 },
  fahrenheit: { dimension: "temperature", size: 5, divisor: 9, zero: 32 },
  count: { dimension: "count", size: 1 },
  "kg-per-m2": { dimension: "body-mass-index", size: 1 },
  ratio: { dimension: "ratio", size: 1 },
};

// Multiplying before dividing keeps exact factors exact (1 lb is exactly 0.45359237 kg).
const toBase = (value: number, { size, divisor = 1, zero = 0 }: UnitScale) =>
  ((value - zero) * size) / divisor;
const fromBase = (base: number, { size, divisor = 1, zero = 0 }: UnitScale) =>
  (base * divisor) / size + zero;

/** True for a unit core can convert and format. */
export function isUnit(unit: string): unit is Unit {
  return Object.hasOwn(UNITS, unit);
}

/** The dimension `unit` measurements, or `undefined` for a unit core does not support. */
export function dimensionOf(unit: string): Dimension | undefined {
  return isUnit(unit) ? UNITS[unit].dimension : undefined;
}

/**
 * Whether a quantity in `from` converts to `to`: both are units of one dimension, or both are the
 * same scale. A scale's values never convert to another scale's.
 */
export function convertible(from: string, to: string): boolean {
  if (isScaleUnit(from) || isScaleUnit(to)) return from === to;
  return isUnit(from) && isUnit(to) && UNITS[from].dimension === UNITS[to].dimension;
}

/**
 * Converts a quantity to another unit of the same dimension without rounding: display
 * precision is applied only when formatting, never to stored or converted values. A scale's
 * value converts only to its own scale, unchanged. Throws when the units are not `convertible`.
 */
export function convertQuantity<U extends ValueUnit>(quantity: Quantity, to: U): Quantity<U> {
  const from = quantity.unit;
  if (!convertible(from, to)) throw new Error(`Cannot convert ${from} to ${to}`);
  if (from === to || !isUnit(from) || !isUnit(to)) return { value: quantity.value, unit: to };
  return { value: fromBase(toBase(quantity.value, UNITS[from]), UNITS[to]), unit: to };
}

/**
 * Converts a difference between two values, such as a chart's minimum span, to another unit of
 * the same dimension: a span has no zero point, so 1 °C of difference is 1.8 °F, not 33.8 °F.
 */
export function convertDifference<U extends ValueUnit>(difference: Quantity, to: U): Quantity<U> {
  const from = difference.unit;
  if (!convertible(from, to)) throw new Error(`Cannot convert ${from} to ${to}`);
  if (from === to || !isUnit(from) || !isUnit(to)) return { value: difference.value, unit: to };
  const base = toBase(difference.value, UNITS[from]) - toBase(0, UNITS[from]);
  return { value: fromBase(base, UNITS[to]) - fromBase(0, UNITS[to]), unit: to };
}
