import {
  isWholeUnit,
  noteFits,
  type QuantityDisplay,
  type RenderText,
  type TextDescriptor,
  valueViolation,
} from "@wellkin/core";
import type { FieldErrorMessages, FieldErrors } from "@wellkin/core/web";
import { type Measurement, scaleOf } from "./display.ts";
import type { BiometricsText } from "./biometrics-text.ts";

// What the recording sheet and the inline edit share about a reading's fields: the client-side
// checks that mirror the server's rules, and the inline copy for each rule the server enforces.

type Display = QuantityDisplay;

/**
 * "Enter a value from 20 kg to 400 kg.", in the user's unit; on a scale or a count, "Enter a whole
 * number from 0 to 10."
 */
export function limitsText(measurement: Measurement, display: Display): BiometricsText {
  const values = display.bounds
    ? { min: String(display.bounds.min), max: String(display.bounds.max) }
    : { min: display.format(measurement.limits.min), max: display.format(measurement.limits.max) };
  return isWholeUnit(display.unit)
    ? { key: "modules.biometrics.fields.outsideScale", values }
    : { key: "modules.biometrics.fields.outsideLimits", values };
}

/** The inline copy for each rule the server reports on a reading's value. */
export function valueRuleMessages(measurement: Measurement, display: Display) {
  const text = limitsText(measurement, display);
  return { outside_limits: text, not_whole_number: text };
}

/**
 * How a measurement's value field reads: a quantity's decimal in the user's unit; a scale's whole
 * number with its ends' meanings as the hint, "0 = None, 10 = Very high".
 */
export function valueInput(measurement: Measurement, display: Display, text: RenderText) {
  const scale = scaleOf(measurement);
  if (!scale) return { unit: display.symbol, inputMode: "decimal" as const };
  const label = (end: TextDescriptor | null) => (end === null ? "" : text(end));
  const hint: BiometricsText = {
    key: "modules.biometrics.scale.ends",
    values: {
      min: String(scale.min),
      low: label(scale.low),
      max: String(scale.max),
      high: label(scale.high),
    },
  };
  return { inputMode: "numeric" as const, hint };
}

/** The inline copy for each rule the server reports on a reading's fields. */
export function readingRuleMessages(
  measurement: Measurement,
  display: Display,
): FieldErrorMessages {
  return {
    value: valueRuleMessages(measurement, display),
    "readings.0.value": valueRuleMessages(measurement, display),
    takenAt: {
      in_future: { key: "modules.biometrics.fields.inFuture" } satisfies BiometricsText,
    },
    note: { too_long: { key: "modules.biometrics.fields.noteTooLong" } satisfies BiometricsText },
  };
}

/** The number typed in the user's unit, or why it cannot be sent. */
export function checkValue(
  typed: string,
  measurement: Measurement,
  display: Display,
): { value: number } | { error: BiometricsText } {
  const value = typed.trim() === "" ? Number.NaN : Number(typed.trim());
  if (!Number.isFinite(value)) return { error: { key: "modules.biometrics.fields.enterNumber" } };
  const limits = {
    min: display.convert(measurement.limits.min),
    max: display.convert(measurement.limits.max),
  };
  if (valueViolation(value, limits, isWholeUnit(display.unit))) {
    return { error: limitsText(measurement, display) };
  }
  return { value };
}

/** Why the note typed cannot be sent, if it cannot: the server's rule, checked before a round trip. */
export function checkNote(typed: string): BiometricsText | undefined {
  return !noteFits(typed) ? { key: "modules.biometrics.fields.noteTooLong" } : undefined;
}

/**
 * The server reports the time as `takenAt`, and a recording's only reading's value as
 * `readings.0.value`; the forms show them on the date and value fields.
 */
export function onFormFields(errors: FieldErrors): FieldErrors {
  const { takenAt, "readings.0.value": readingValue, ...rest } = errors;
  return {
    ...rest,
    ...(takenAt ? { date: takenAt } : {}),
    ...(readingValue ? { value: readingValue } : {}),
  };
}
