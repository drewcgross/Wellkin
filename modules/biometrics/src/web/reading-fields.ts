import { type DescriptorOf, noteFits, type QuantityDisplay } from "@wellkin/core";
import type { FieldErrorMessages, FieldErrors } from "@wellkin/core/web";
import type { BiometricsMessages } from "../../messages.ts";
import type { Measure } from "./display.ts";

// What the Quick log and the inline edit share about a reading's fields: the client-side checks
// that mirror the server's rules, and the inline copy for each rule the server enforces.

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Display = QuantityDisplay;

/** "Enter a value from 20 kg to 400 kg.", in the user's unit. */
export function limitsText(measure: Measure, display: Display): BiometricsText {
  return {
    key: "modules.biometrics.quickLog.outsideLimits",
    values: { min: display.format(measure.limits.min), max: display.format(measure.limits.max) },
  };
}

/** The inline copy for each rule the server reports on a reading's fields. */
export function readingRuleMessages(measure: Measure, display: Display): FieldErrorMessages {
  return {
    value: { outside_limits: limitsText(measure, display) },
    "readings.0.value": { outside_limits: limitsText(measure, display) },
    takenAt: {
      in_future: { key: "modules.biometrics.quickLog.inFuture" } satisfies BiometricsText,
    },
    note: { too_long: { key: "modules.biometrics.quickLog.noteTooLong" } satisfies BiometricsText },
  };
}

/** The number typed in the user's unit, or why it cannot be sent. */
export function checkValue(
  typed: string,
  measure: Measure,
  display: Display,
): { value: number } | { error: BiometricsText } {
  const value = typed.trim() === "" ? Number.NaN : Number(typed.trim());
  if (!Number.isFinite(value)) return { error: { key: "modules.biometrics.quickLog.enterNumber" } };
  const min = display.convert(measure.limits.min);
  const max = display.convert(measure.limits.max);
  if (value < min || value > max) return { error: limitsText(measure, display) };
  return { value };
}

/** Why the note typed cannot be sent, if it cannot: the server's rule, checked before a round trip. */
export function checkNote(typed: string): BiometricsText | undefined {
  return !noteFits(typed) ? { key: "modules.biometrics.quickLog.noteTooLong" } : undefined;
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
