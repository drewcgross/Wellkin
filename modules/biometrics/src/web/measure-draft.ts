import { type DescriptorOf, Dimension } from "@wellkin/core";
import type { FieldErrors } from "@wellkin/core/web";
import type { BiometricsMessages } from "../../messages.ts";
import { type CustomScale, normalizeScale, ScaleRule, scaleViolations } from "../custom-scale.ts";
import { descriptionViolation, MeasureRule, nameViolation } from "../measure-text.ts";
import { CUSTOM_DIMENSIONS, type CustomDimension, isCustomDimension } from "../custom-quantity.ts";
import type { CustomMeasure } from "./display.ts";

// What the custom measure form holds and checks before a round trip, with the server's rules.

type BiometricsText = DescriptorOf<BiometricsMessages>;

/** How a new measure is assessed: a quantity of one dimension, or a scale. */
export const SCALE = "scale";
export type MeasureKind = CustomDimension | typeof SCALE;
export const MEASURE_KINDS: readonly MeasureKind[] = [...CUSTOM_DIMENSIONS, SCALE];

export interface MeasureDraft {
  name: string;
  description: string;
  kind: MeasureKind;
  /** A scale's fields, as typed. */
  min: string;
  max: string;
  lowLabel: string;
  highLabel: string;
}

/** The inline copy for each rule the server reports on the form's fields. */
export const RULE_TEXT = {
  name: {
    [MeasureRule.Required]: { key: "modules.biometrics.customMeasure.nameRequired" },
    [MeasureRule.TooLong]: { key: "modules.biometrics.customMeasure.nameTooLong" },
  },
  description: {
    [MeasureRule.TooLong]: { key: "modules.biometrics.customMeasure.descriptionTooLong" },
  },
  "scale.max": {
    [ScaleRule.NotAboveMin]: { key: "modules.biometrics.customMeasure.maxNotAboveMin" },
  },
  "scale.lowLabel": {
    [ScaleRule.TooLong]: { key: "modules.biometrics.customMeasure.labelTooLong" },
  },
  "scale.highLabel": {
    [ScaleRule.TooLong]: { key: "modules.biometrics.customMeasure.labelTooLong" },
  },
} as const satisfies Record<string, Partial<Record<string, BiometricsText>>>;

const SCALE_RULE_TEXT: Record<ScaleRule, BiometricsText> = {
  [ScaleRule.NotAboveMin]: RULE_TEXT["scale.max"][ScaleRule.NotAboveMin],
  [ScaleRule.TooLong]: RULE_TEXT["scale.lowLabel"][ScaleRule.TooLong],
};

/** The form as it opens: blank for a new measure, else `measure` as it is. */
/** A custom measure's dimension as a kind; mass, the form's first, for a new one. */
const kindOf = (dimension: Dimension | null | undefined): MeasureKind =>
  dimension && isCustomDimension(dimension) ? dimension : Dimension.Mass;

export function draftOf(measure: CustomMeasure | undefined): MeasureDraft {
  const scale = measure?.scale;
  return {
    name: measure?.name ?? "",
    description: measure?.description ?? "",
    kind: scale ? SCALE : kindOf(measure?.dimension),
    min: scale ? String(scale.min) : "0",
    max: scale ? String(scale.max) : "10",
    lowLabel: scale?.lowLabel ?? "",
    highLabel: scale?.highLabel ?? "",
  };
}

const WHOLE = /^-?\d{1,7}$/;
const ENTER_WHOLE: BiometricsText = { key: "modules.biometrics.customMeasure.enterWholeNumber" };

/** The scale typed, or the inline errors that stop it being sent. */
function checkScale(draft: MeasureDraft): { scale: CustomScale } | { errors: FieldErrors } {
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

/** What the form sends: the measure's text and how it is assessed. */
export type MeasureSent = { name: string; description: string } & (
  | { dimension: CustomDimension; scale?: undefined }
  | { dimension?: undefined; scale: CustomScale }
);

/** The measure the draft describes, or the inline errors that stop it being sent. */
export function checkDraft(draft: MeasureDraft): { sent: MeasureSent } | { errors: FieldErrors } {
  const nameRule = nameViolation(draft.name);
  const descriptionRule = descriptionViolation(draft.description);
  const errors: FieldErrors = {
    ...(nameRule ? { name: RULE_TEXT.name[nameRule] } : {}),
    ...(descriptionRule ? { description: RULE_TEXT.description[MeasureRule.TooLong] } : {}),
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
