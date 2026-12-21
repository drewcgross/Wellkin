import { LOCALE } from "../text/locale.ts";
import type { UnitSystem } from "../user/user.ts";
import type { Quantity } from "./convert.ts";
import type { Dimension, Unit, UnitOf } from "./dimension.ts";
import { isScaleUnit, type ValueUnit } from "./scale.ts";

// The unit each dimension is shown in when a display spec names none: length is a body
// measurement's (cm/in), not a distance's.
const DEFAULTS = {
  mass: { metric: "kg", imperial: "lb" },
  length: { metric: "cm", imperial: "in" },
  percent: { metric: "percent", imperial: "percent" },
  "heart-rate": { metric: "bpm", imperial: "bpm" },
  pressure: { metric: "mmHg", imperial: "mmHg" },
  time: { metric: "ms", imperial: "ms" },
  "respiratory-rate": { metric: "breaths-per-min", imperial: "breaths-per-min" },
  temperature: { metric: "celsius", imperial: "fahrenheit" },
  count: { metric: "count", imperial: "count" },
  // BMI is kg/m² in either unit system.
  "body-mass-index": { metric: "kg-per-m2", imperial: "kg-per-m2" },
  ratio: { metric: "ratio", imperial: "ratio" },
} as const satisfies { [D in Dimension]: Record<UnitSystem, UnitOf<D>> };

/** The units a `dimension` is shown in, across unit systems, when its display spec names none. */
export type DefaultDisplayUnitOf<D extends Dimension> = (typeof DEFAULTS)[D][UnitSystem];

const DEFAULT_DISPLAY_UNITS: {
  [D in Dimension]: Readonly<Record<UnitSystem, DefaultDisplayUnitOf<D>>>;
} = DEFAULTS;

/**
 * The unit a user with `unitSystem` sees and enters a `dimension` in, unless its display spec names
 * another (`DisplaySpec.displayUnits`).
 */
export function displayUnit<D extends Dimension>(
  dimension: D,
  unitSystem: UnitSystem,
): DefaultDisplayUnitOf<D> {
  return DEFAULT_DISPLAY_UNITS[dimension][unitSystem];
}

/**
 * How each unit is written: Intl's sanctioned unit identifier where one exists (ECMA-402
 * IsSanctionedSingleUnitIdentifier), otherwise a fixed symbol after the number. Count, a ratio
 * and a scale's values are unitless and written as bare numbers. BMI is written bare too: its
 * kg/m² is understood, and only clutters the value.
 */
const WRITTEN_AS: Record<Unit, { intl: string } | { symbol: string }> = {
  kg: { intl: "kilogram" },
  lb: { intl: "pound" },
  cm: { intl: "centimeter" },
  in: { intl: "inch" },
  m: { intl: "meter" },
  km: { intl: "kilometer" },
  ft: { intl: "foot" },
  yd: { intl: "yard" },
  mi: { intl: "mile" },
  percent: { intl: "percent" },
  bpm: { symbol: "bpm" },
  mmHg: { symbol: "mmHg" },
  ms: { intl: "millisecond" },
  "breaths-per-min": { symbol: "breaths/min" },
  celsius: { intl: "celsius" },
  fahrenheit: { intl: "fahrenheit" },
  count: { symbol: "" },
  "kg-per-m2": { symbol: "" },
  ratio: { symbol: "" },
};

const BARE = { symbol: "" } as const;

function writtenAs(unit: ValueUnit): { intl: string } | { symbol: string } {
  return isScaleUnit(unit) ? BARE : WRITTEN_AS[unit];
}

/** Decimal places of a display step: 0.1 → 1, 0.25 → 2, 1 → 0. */
function decimalsOf(step: number): number {
  return String(step).split(".")[1]?.length ?? 0;
}

// A power-of-ten step shows its decimals even when zero ("82.0 kg"); a quarter step does not.
const isPowerOfTen = (step: number) => Number.isInteger(Math.log10(step));

function numberFormat(unit: ValueUnit, step: number): Intl.NumberFormat {
  const decimals = decimalsOf(step);
  const written = writtenAs(unit);
  return new Intl.NumberFormat(LOCALE, {
    ...("intl" in written ? { style: "unit", unit: written.intl, unitDisplay: "short" } : {}),
    maximumFractionDigits: decimals,
    minimumFractionDigits: isPowerOfTen(step) ? decimals : 0,
  });
}

/** Rounds `value` to the nearest multiple of `step`, for display or input only. */
export function roundToStep(value: number, step: number): number {
  return Number((Math.round(value / step) * step).toFixed(decimalsOf(step)));
}

/**
 * A quantity for display ("82.4 kg", "22.5%", "36.8°C", "61 bpm", "7" on a scale), rounded to the
 * measurement's display step for its unit. Never apply to a value that is stored.
 */
export function formatQuantity(quantity: Quantity<ValueUnit>, step: number): string {
  const number = numberFormat(quantity.unit, step).format(roundToStep(quantity.value, step));
  const written = writtenAs(quantity.unit);
  if ("intl" in written || written.symbol === "") return number;
  return `${number} ${written.symbol}`;
}

/**
 * A displayed quantity split into its number and its unit ("82.0" and "kg", "22.5" and "%"), so
 * they can be set apart, and whether a space parts them as `formatQuantity` writes them ("82.0 kg"
 * but "22.5%"); the unit is empty for a unitless value. Rounded as `formatQuantity`.
 */
export function quantityParts(
  quantity: Quantity<ValueUnit>,
  step: number,
): { number: string; unit: string; spaced: boolean } {
  const number = numberFormat(quantity.unit, step)
    .formatToParts(roundToStep(quantity.value, step))
    .flatMap(({ type, value }) => (type === "unit" || type === "literal" ? [] : [value]))
    .join("");
  const unit = unitSymbol(quantity.unit);
  const written = formatQuantity(quantity, step);
  return { number, unit, spaced: unit !== "" && written.endsWith(` ${unit}`) };
}

/**
 * The symbol a unit is written with: the suffix of a value field ("kg", "in", "%", "bpm"); none
 * for a scale.
 */
export function unitSymbol(unit: ValueUnit): string {
  const written = writtenAs(unit);
  if (!("intl" in written)) return written.symbol;
  return (
    numberFormat(unit, 1)
      .formatToParts(1)
      .find((part) => part.type === "unit")?.value ?? unit
  );
}
