import type { Dimension, Unit, UnitOf } from "./dimension.ts";

export type MassUnit = UnitOf<"mass">;

/** A dimensioned value. Capability outputs always carry the canonical unit. */
export interface Quantity<U extends string = string> {
  readonly value: number;
  readonly unit: U;
}

// Exact by definition (international avoirdupois pound and international inch, 1959).
const KILOGRAMS_PER_POUND = 0.45359237;
const CENTIMETRES_PER_INCH = 2.54;

/** Each unit's dimension, and its size in that dimension's base unit (kg, cm, percent). */
const UNITS: Record<Unit, { dimension: Dimension; base: number }> = {
  kg: { dimension: "mass", base: 1 },
  lb: { dimension: "mass", base: KILOGRAMS_PER_POUND },
  cm: { dimension: "length", base: 1 },
  in: { dimension: "length", base: CENTIMETRES_PER_INCH },
  percent: { dimension: "percent", base: 1 },
};

/** True for a unit core can convert and format. */
export function isUnit(unit: string): unit is Unit {
  return Object.hasOwn(UNITS, unit);
}

/** The dimension `unit` measures, or `undefined` for a unit core does not support. */
export function dimensionOf(unit: string): Dimension | undefined {
  return isUnit(unit) ? UNITS[unit].dimension : undefined;
}

/**
 * Converts a quantity to another unit of the same dimension without rounding: display
 * precision is applied only when formatting, never to stored or converted values. Throws when
 * the quantity's unit is unsupported or measures another dimension.
 */
export function convertQuantity<U extends Unit>(quantity: Quantity, to: U): Quantity<U> {
  const from = quantity.unit;
  if (!isUnit(from) || UNITS[from].dimension !== UNITS[to].dimension) {
    throw new Error(`Cannot convert ${from} to ${to}`);
  }
  if (from === to) return { value: quantity.value, unit: to };
  // Multiplying before dividing keeps exact factors exact (1 lb is exactly 0.45359237 kg).
  return { value: (quantity.value * UNITS[from].base) / UNITS[to].base, unit: to };
}
