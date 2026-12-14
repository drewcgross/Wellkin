import { type Quantity, scaleUnit, type ValueUnit } from "@wellkin/core";
import { MeasureOrigin } from "./catalogue.ts";
import type { AnyQuantitySpec, CustomDimension } from "./custom-quantity.ts";
import { type Derivation, RECORDED } from "./derived.ts";
import type { CustomScale } from "./custom-scale.ts";

/** How a custom measure is assessed now: a quantity of one dimension, or a bounded scale. */
export type CustomAssessment =
  | { quantity: AnyQuantitySpec; scale: null }
  | { quantity: null; scale: CustomScale };

/**
 * A measure a user made (ADR 0007, spec #51 "Custom measures"). Its name and description are the
 * user's own text, shown as typed and never translated.
 */
export type CustomMeasure = {
  /** A UUID. */
  id: string;
  name: string;
  description: string;
  /** Pass back as `expectedVersion` to edit it or change its definition. */
  version: number;
  /** The id of its current measure definition. */
  definition: string;
} & CustomAssessment;

/** Whether the caller has live readings of a measure: any, and any under an earlier definition. */
export interface ReadingPresence {
  hasReadings: boolean;
  hasEarlierReadings: boolean;
}

export const NO_READINGS: ReadingPresence = { hasReadings: false, hasEarlierReadings: false };

/**
 * How `listMeasures` describes a custom measure: values as canonical-unit quantities. Always
 * recorded, never derived.
 */
export interface CustomMeasureDescription extends ReadingPresence, Derivation {
  id: string;
  origin: typeof MeasureOrigin.Custom;
  name: string;
  description: string;
  version: number;
  definition: string;
  dimension: CustomDimension | null;
  canonicalUnit: string;
  precision: Readonly<Record<string, number>>;
  limits: { min: Quantity; max: Quantity };
  minChartSpan: Quantity;
  scale: CustomScale | null;
}

/** The unit a custom measure's current values are stored and reported in. */
export const customUnit = (assessment: CustomAssessment): ValueUnit =>
  assessment.scale ? scaleUnit(assessment.scale) : assessment.quantity.canonicalUnit;

export function describeCustomMeasure(
  measure: CustomMeasure,
  presence: ReadingPresence,
): CustomMeasureDescription {
  const unit = customUnit(measure);
  const inUnit = (value: number): Quantity => ({ value, unit });
  const about = {
    id: measure.id,
    origin: MeasureOrigin.Custom,
    name: measure.name,
    description: measure.description,
    version: measure.version,
    definition: measure.definition,
    ...presence,
    ...RECORDED,
    canonicalUnit: unit,
  };
  if (measure.scale) {
    const { min, max } = measure.scale;
    return {
      ...about,
      dimension: null,
      precision: { [unit]: 1 },
      limits: { min: inUnit(min), max: inUnit(max) },
      minChartSpan: inUnit(max - min),
      scale: { ...measure.scale },
    };
  }
  const { quantity } = measure;
  return {
    ...about,
    dimension: quantity.dimension,
    precision: quantity.precision,
    limits: { min: inUnit(quantity.limits.min), max: inUnit(quantity.limits.max) },
    minChartSpan: inUnit(quantity.minChartSpan),
    scale: null,
  };
}
