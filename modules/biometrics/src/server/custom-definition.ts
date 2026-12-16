import { CapabilityError, ErrorCode } from "@wellkin/core";
import { z } from "zod";
import { CUSTOM_DIMENSIONS, type CustomDimension, customQuantity } from "../custom-quantity.ts";
import {
  type CustomScale,
  SCALE_BOUND_LIMIT,
  SCALE_LABEL_MAX_LENGTH,
  scaleViolations,
  type ScaleDraft,
} from "../custom-scale.ts";
import { ValueType } from "./schema.ts";

// How a custom measurement's definition is sent to createMeasurement and changeMeasurementDefinition: the
// dimension of a quantity, or a scale's bounds and end labels.

const bound = z.number().int().min(-SCALE_BOUND_LIMIT).max(SCALE_BOUND_LIMIT);
const endLabel = (end: string) =>
  z
    .string()
    .nullable()
    .optional()
    .meta({
      description: `What the scale's ${end} end means, e.g. "None". Up to ${SCALE_LABEL_MAX_LENGTH} characters; trimmed; blank or left out for no label.`,
    });

export const definitionFields = {
  dimension: z.enum(CUSTOM_DIMENSIONS).optional().meta({
    description:
      "For a quantity: what its values measurement; they are entered in any unit of it and stored in its canonical unit. `count` is a unitless number of things. Never `body-mass-index` or `ratio`: only derived measurements have those. Send this or `scale`.",
  }),
  scale: z
    .strictObject({
      min: bound.meta({ description: "The lowest value, a whole number." }),
      max: bound.meta({ description: "The highest value, a whole number above `min`." }),
      lowLabel: endLabel("low"),
      highLabel: endLabel("high"),
    })
    .optional()
    .meta({
      description:
        "For a bounded scale: its values are whole numbers from `min` to `max` inclusive, in the unit `scale:<min>-<max>`. Send this or `dimension`.",
    }),
};

/** Refines an input holding `definitionFields` to have exactly one of them. */
export function oneDefinition(
  { dimension, scale }: { dimension?: unknown; scale?: unknown },
  issues: z.RefinementCtx,
) {
  if ((dimension === undefined) === (scale === undefined)) {
    issues.addIssue({
      code: "custom",
      path: ["dimension"],
      message: "Send either a dimension or a scale",
    });
  }
}

/** Each rule `scale` breaks, on its input field (`scale.max`); none when there is no scale. */
export const scaleFieldViolations = (scale: ScaleDraft | undefined) =>
  scale === undefined
    ? []
    : scaleViolations(scale).map(({ field, rule }) => ({ field: `scale.${field}`, rule }));

/** Fails with rule_violation listing `violations`, if there are any. */
export function assertNoViolations(violations: readonly { field: string; rule: string }[]) {
  if (violations.length > 0) {
    throw new CapabilityError(ErrorCode.RuleViolation, "The measurement breaks a rule", {
      violations,
    });
  }
}

/** The value type fields of a definition row for a quantity of `dimension` or for `scale`. */
export function definitionValues(
  sent:
    | { dimension: CustomDimension; scale?: undefined }
    | { dimension?: undefined; scale: CustomScale },
) {
  return sent.scale
    ? {
        valueType: ValueType.Scale,
        canonicalUnit: null,
        scaleMin: sent.scale.min,
        scaleMax: sent.scale.max,
        lowLabel: sent.scale.lowLabel,
        highLabel: sent.scale.highLabel,
      }
    : {
        valueType: ValueType.Quantity,
        canonicalUnit: customQuantity(sent.dimension).canonicalUnit,
        scaleMin: null,
        scaleMax: null,
        lowLabel: null,
        highLabel: null,
      };
}
