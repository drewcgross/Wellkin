import { Dimension } from "@wellkin/core";
import type { FieldErrors } from "@wellkin/core/web";
import { type CustomScale, normalizeScale, ScaleRule, scaleViolations } from "../custom-scale.ts";
import { descriptionViolation, MeasurementRule, nameViolation } from "../measurement-text.ts";
import { CUSTOM_DIMENSIONS, type CustomDimension, isCustomDimension } from "../custom-quantity.ts";
import type { CustomMeasurement } from "./display.ts";
import type { BiometricsText } from "./biometrics-text.ts";

// What the custom measurement form holds and checks before a round trip, with the server's rules.

/** How a new measurement is assessed: a quantity of one dimension, or a scale. */
export const SCALE = "scale";
export type MeasurementKind = CustomDimension | typeof SCALE;
export const MEASUREMENT_KINDS: readonly MeasurementKind[] = [...CUSTOM_DIMENSIONS, SCALE];

export interface MeasurementDraft {
  name: string;
  description: string;
  kind: MeasurementKind;
  /** A scale's fields, as typed. */
  min: string;
  max: string;
  lowLabel: string;
  highLabel: string;
}

/** The same form, field for field: nothing to lose. */
export const sameDraft = (one: MeasurementDraft, other: MeasurementDraft) =>
  one.name === other.name &&
  one.description === other.description &&
  one.kind === other.kind &&
  one.min === other.min &&
  one.max === other.max &&
  one.lowLabel === other.lowLabel &&
  one.highLabel === other.highLabel;

/** The inline copy for each rule the server reports on the form's fields. */
export const RULE_TEXT = {
  name: {
    [MeasurementRule.Required]: { key: "modules.biometrics.customMeasurement.nameRequired" },
    [MeasurementRule.TooLong]: { key: "modules.biometrics.customMeasurement.nameTooLong" },
  },
  description: {
    [MeasurementRule.TooLong]: { key: "modules.biometrics.customMeasurement.descriptionTooLong" },
  },
  "scale.max": {
    [ScaleRule.NotAboveMin]: { key: "modules.biometrics.customMeasurement.maxNotAboveMin" },
  },
  "scale.lowLabel": {
    [ScaleRule.TooLong]: { key: "modules.biometrics.customMeasurement.labelTooLong" },
  },
  "scale.highLabel": {
    [ScaleRule.TooLong]: { key: "modules.biometrics.customMeasurement.labelTooLong" },
  },
} as const satisfies Record<string, Partial<Record<string, BiometricsText>>>;

const SCALE_RULE_TEXT: Record<ScaleRule, BiometricsText> = {
  [ScaleRule.NotAboveMin]: RULE_TEXT["scale.max"][ScaleRule.NotAboveMin],
  [ScaleRule.TooLong]: RULE_TEXT["scale.lowLabel"][ScaleRule.TooLong],
};

/** The form as it opens: blank for a new measurement, else `measurement` as it is. */
/** A custom measurement's dimension as a kind; mass, the form's first, for a new one. */
const kindOf = (dimension: Dimension | null | undefined): MeasurementKind =>
  dimension && isCustomDimension(dimension) ? dimension : Dimension.Mass;

export function draftOf(measurement: CustomMeasurement | undefined): MeasurementDraft {
  const scale = measurement?.scale;
  return {
    name: measurement?.name ?? "",
    description: measurement?.description ?? "",
    kind: scale ? SCALE : kindOf(measurement?.dimension),
    min: scale ? String(scale.min) : "0",
    max: scale ? String(scale.max) : "10",
    lowLabel: scale?.lowLabel ?? "",
    highLabel: scale?.highLabel ?? "",
  };
}

const WHOLE = /^-?\d{1,7}$/;
const ENTER_WHOLE: BiometricsText = {
  key: "modules.biometrics.customMeasurement.enterWholeNumber",
};

/** The scale typed, or the inline errors that stop it being sent. */
function checkScale(draft: MeasurementDraft): { scale: CustomScale } | { errors: FieldErrors } {
  const min = draft.min.trim();
  const max = draft.max.trim();
  const errors: Record<string, BiometricsText> = {
    ...(WHOLE.test(min) ? {} : { "scale.min": ENTER_WHOLE }),
    ...(WHOLE.test(max) ? {} : { "scale.max": ENTER_WHOLE }),
  };
  const scale = { ...draft, min: Number(min), max: Number(max) };
  for (const { field, rule } of scaleViolations(scale)) {
    errors[`scale.${field}`] ??= SCALE_RULE_TEXT[rule];
  }
  return Object.keys(errors).length > 0 ? { errors } : { scale: normalizeScale(scale) };
}

/** What the form sends: the measurement's text and how it is assessed. */
export type MeasurementSent = { name: string; description: string } & (
  | { dimension: CustomDimension; scale?: undefined }
  | { dimension?: undefined; scale: CustomScale }
);

/** The measurement the draft describes, or the inline errors that stop it being sent. */
export function checkDraft(
  draft: MeasurementDraft,
): { sent: MeasurementSent } | { errors: FieldErrors } {
  const nameRule = nameViolation(draft.name);
  const descriptionRule = descriptionViolation(draft.description);
  const errors: FieldErrors = {
    ...(nameRule ? { name: RULE_TEXT.name[nameRule] } : {}),
    ...(descriptionRule ? { description: RULE_TEXT.description[MeasurementRule.TooLong] } : {}),
  };
  const text = { name: draft.name, description: draft.description };
  if (draft.kind !== SCALE) {
    return Object.keys(errors).length > 0
      ? { errors }
      : { sent: { ...text, dimension: draft.kind } };
  }
  const scale = checkScale(draft);
  if ("errors" in scale) return { errors: { ...errors, ...scale.errors } };
  return Object.keys(errors).length > 0 ? { errors } : { sent: { ...text, scale: scale.scale } };
}
