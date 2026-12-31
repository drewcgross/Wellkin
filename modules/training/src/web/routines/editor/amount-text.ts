import { type QuantityDisplay, ValueRule, valueViolation } from "@wellkin/core";

// A number, or a range of them, as it is typed into a field and tidied there.

/** What typed text reads as, in the unit it was typed in. A single number has no `high`. */
export type AmountEntry =
  | { kind: "empty" }
  | { kind: "amount"; low: number; high: number | null }
  | { kind: "unreadable" };

const RANGE_SEPARATOR = /\s*(?:-|–|—|\bto\b)\s*/;
const NUMBER = /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;

/** Reads `typed`, with or without `unit` after it. Ends come back in order, equal ends as one. */
export function parseAmount(typed: string, unit = ""): AmountEntry {
  let text = typed.trim().toLowerCase();
  if (text === "") return { kind: "empty" };
  if (unit !== "" && text.endsWith(unit.toLowerCase())) text = text.slice(0, -unit.length).trim();
  const parts = text.split(RANGE_SEPARATOR);
  if (parts.length > 2 || !parts.every((part) => NUMBER.test(part))) return { kind: "unreadable" };
  const ends = parts.map((part) => Number(part.replace(",", ".")));
  const [low, high] = [Math.min(...ends), Math.max(...ends)];
  return { kind: "amount", low, high: low === high ? null : high };
}

/** What a field takes: its limits and whether it is whole, in the unit values are stored in. */
export interface AmountRules {
  limits: { min: number; max: number };
  whole: boolean;
}

/** The rule the ends of an amount break, if any, in the unit they are stored in. */
export const amountRule = (
  ends: readonly number[],
  { limits, whole }: AmountRules,
): ValueRule | undefined =>
  ends.map((end) => valueViolation(end, limits, whole)).find((rule) => rule !== undefined);

/** `limits` in `display`'s unit, rounded inward to its step so both ends can be entered. */
export function shownLimits(
  { min, max }: AmountRules["limits"],
  unit: string,
  display: QuantityDisplay,
): { min: number; max: number } {
  const shown = (value: number) => display.convert({ value, unit });
  return { min: Math.ceil(shown(min)), max: Math.floor(shown(max)) };
}
