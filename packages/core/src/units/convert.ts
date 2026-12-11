export type MassUnit = "kg" | "lb";

/** A dimensioned value. Capability outputs always carry the canonical unit. */
export interface Quantity<U extends string = string> {
  readonly value: number;
  readonly unit: U;
}

// Exact by definition (international avoirdupois pound, 1959).
const KILOGRAMS_PER_POUND = 0.45359237;

const KILOGRAMS_PER_UNIT: Record<MassUnit, number> = {
  kg: 1,
  lb: KILOGRAMS_PER_POUND,
};

/**
 * Converts a mass to another unit without rounding: display precision is
 * applied only when formatting, never to stored or converted values.
 */
export function convertQuantity(quantity: Quantity<MassUnit>, to: MassUnit): Quantity<MassUnit> {
  if (quantity.unit === to) return quantity;
  const kilograms = quantity.value * KILOGRAMS_PER_UNIT[quantity.unit];
  return { value: kilograms / KILOGRAMS_PER_UNIT[to], unit: to };
}
