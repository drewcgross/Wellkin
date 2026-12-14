import { LOCALE } from "../text/locale.ts";
import type { UnitSystem } from "../user/user.ts";
import type { Quantity } from "./convert.ts";
import type { Dimension, Unit, UnitOf } from "./dimension.ts";

const DISPLAY_UNITS: { [D in Dimension]: Record<UnitSystem, UnitOf<D>> } = {
  mass: { metric: "kg", imperial: "lb" },
  length: { metric: "cm", imperial: "in" },
  percent: { metric: "percent", imperial: "percent" },
};

/** The unit a user with `unitSystem` sees and enters a `dimension` in. */
export function displayUnit<D extends Dimension>(dimension: D, unitSystem: UnitSystem): UnitOf<D> {
  return DISPLAY_UNITS[dimension][unitSystem];
}

// Intl's sanctioned unit identifiers (ECMA-402 IsSanctionedSingleUnitIdentifier).
const INTL_UNIT: Record<Unit, string> = {
  kg: "kilogram",
  lb: "pound",
  cm: "centimeter",
  in: "inch",
  percent: "percent",
};

/** Decimal places of a display step: 0.1 → 1, 0.25 → 2, 1 → 0. */
function decimalsOf(step: number): number {
  return String(step).split(".")[1]?.length ?? 0;
}

// A power-of-ten step shows its decimals even when zero ("82.0 kg"); a quarter step does not.
const isPowerOfTen = (step: number) => Number.isInteger(Math.log10(step));

function numberFormat(unit: Unit, step: number): Intl.NumberFormat {
  const decimals = decimalsOf(step);
  return new Intl.NumberFormat(LOCALE, {
    style: "unit",
    unit: INTL_UNIT[unit],
    unitDisplay: "short",
    maximumFractionDigits: decimals,
    minimumFractionDigits: isPowerOfTen(step) ? decimals : 0,
  });
}

/** Rounds `value` to the nearest multiple of `step`, for display or input only. */
export function roundToStep(value: number, step: number): number {
  return Number((Math.round(value / step) * step).toFixed(decimalsOf(step)));
}

/**
 * A quantity for display ("82.4 kg", "32.5 in", "22.5%"), rounded to the measure's display
 * step for its unit. Never apply to a value that is stored.
 */
export function formatQuantity(quantity: Quantity<Unit>, step: number): string {
  return numberFormat(quantity.unit, step).format(roundToStep(quantity.value, step));
}

/** The symbol a unit is written with: the suffix of a value field ("kg", "in", "%"). */
export function unitSymbol(unit: Unit): string {
  return (
    numberFormat(unit, 1)
      .formatToParts(1)
      .find((part) => part.type === "unit")?.value ?? unit
  );
}
