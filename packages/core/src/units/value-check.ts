import { isScaleUnit } from "./scale.ts";

// The check every value against a measure's or metric's limits shares: a reading, a goal's
// target, and the forms that check them before a round trip.

/** The rules a value can break against limits, as a `rule_violation` names them. */
export const ValueRule = {
  /** Outside the plausible range, or a scale's bounds. */
  OutsideLimits: "outside_limits",
  /** Not a whole number in a unit that has none between: a scale's, or a count's. */
  NotWholeNumber: "not_whole_number",
} as const;
export type ValueRule = (typeof ValueRule)[keyof typeof ValueRule];

/**
 * Whether values in `unit` are whole numbers: a bounded scale has no points between its own, and
 * a count is of whole things (spec #51 is silent; a unitless count of fractions means nothing).
 */
export const isWholeUnit = (unit: string): boolean => isScaleUnit(unit) || unit === "count";

/**
 * The rule `value` breaks, if any: not a whole number when `whole`, then outside `limits`
 * (inclusive; none when `null`). `value` and `limits` are in the same unit.
 */
export function valueViolation(
  value: number,
  limits: { min: number; max: number } | null,
  whole: boolean,
): ValueRule | undefined {
  if (whole && !Number.isInteger(value)) return ValueRule.NotWholeNumber;
  if (limits === null) return undefined;
  return value < limits.min || value > limits.max ? ValueRule.OutsideLimits : undefined;
}
