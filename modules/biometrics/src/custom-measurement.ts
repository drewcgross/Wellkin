import { type Quantity, scaleUnit, type ValueUnit } from "@wellkin/core";
import { MeasurementOrigin } from "./catalogue.ts";
import type { AnyQuantitySpec, CustomDimension } from "./custom-quantity.ts";
import { type Derivation, RECORDED } from "./derived.ts";
import type { CustomScale } from "./custom-scale.ts";

/** How a custom measurement is assessed now: a quantity of one dimension, or a bounded scale. */
export type CustomAssessment =
  | { quantity: AnyQuantitySpec; scale: null }
  | { quantity: null; scale: CustomScale };

/**
 * A measurement a user made (ADR 0007). Its name and description are the user's own text, shown as
 * typed and never translated.
 */
export type CustomMeasurement = {
  /** A UUID. */
  id: string;
  name: string;
  description: string;
  /** Pass back as `expectedVersion` to edit it or change its definition. */
  version: number;
  /** The id of its current measurement definition. */
  definition: string;
} & CustomAssessment;

/** Whether the user has live readings of a measurement: any, and any under an earlier definition. */
export interface ReadingPresence {
  hasReadings: boolean;
  hasEarlierReadings: boolean;
}

export const NO_READINGS: ReadingPresence = { hasReadings: false, hasEarlierReadings: false };

/**
 * How `listMeasurements` describes a custom measurement: values as canonical-unit quantities. Always
 * recorded, never derived.
 */
export interface CustomMeasurementDescription extends ReadingPresence, Derivation {
  id: string;
  origin: typeof MeasurementOrigin.Custom;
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

/** The unit a custom measurement's current values are stored and reported in. */
export const customUnit = (assessment: CustomAssessment): ValueUnit =>
  assessment.scale ? scaleUnit(assessment.scale) : assessment.quantity.canonicalUnit;

export function describeCustomMeasurement(
  measurement: CustomMeasurement,
  presence: ReadingPresence,
): CustomMeasurementDescription {
  const unit = customUnit(measurement);
  const inUnit = (value: number): Quantity => ({ value, unit });
  const about = {
    id: measurement.id,
    origin: MeasurementOrigin.Custom,
    name: measurement.name,
    description: measurement.description,
    version: measurement.version,
    definition: measurement.definition,
    ...presence,
    ...RECORDED,
    canonicalUnit: unit,
  };
  if (measurement.scale) {
    const { min, max } = measurement.scale;
    return {
      ...about,
      dimension: null,
      precision: { [unit]: 1 },
      limits: { min: inUnit(min), max: inUnit(max) },
      minChartSpan: inUnit(max - min),
      scale: { ...measurement.scale },
    };
  }
  const { quantity } = measurement;
  return {
    ...about,
    dimension: quantity.dimension,
    precision: quantity.precision,
    limits: { min: inUnit(quantity.limits.min), max: inUnit(quantity.limits.max) },
    minChartSpan: inUnit(quantity.minChartSpan),
    scale: null,
  };
}
