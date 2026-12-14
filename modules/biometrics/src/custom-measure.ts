import type { Dimension, Quantity } from "@wellkin/core";
import { MeasureOrigin } from "./catalogue.ts";
import type { AnyQuantitySpec } from "./custom-quantity.ts";

/**
 * A measure a user made (ADR 0007, spec #51 "Custom measures"). Its name and description are the
 * user's own text, shown as typed and never translated.
 */
export interface CustomMeasure {
  /** A UUID. */
  id: string;
  name: string;
  description: string;
  /** Pass back as `expectedVersion` to edit it. */
  version: number;
  quantity: AnyQuantitySpec;
}

/** How `listMeasures` describes a custom measure: dimensioned values as canonical-unit quantities. */
export interface CustomMeasureDescription {
  id: string;
  origin: typeof MeasureOrigin.Custom;
  name: string;
  description: string;
  version: number;
  /** Whether the caller has a live reading of it, under any definition. */
  hasReadings: boolean;
  dimension: Dimension;
  canonicalUnit: string;
  precision: Readonly<Record<string, number>>;
  limits: { min: Quantity; max: Quantity };
  minChartSpan: Quantity;
  scale: null;
}

export function describeCustomMeasure(
  { id, name, description, version, quantity }: CustomMeasure,
  hasReadings: boolean,
): CustomMeasureDescription {
  const inCanonical = (value: number): Quantity => ({ value, unit: quantity.canonicalUnit });
  return {
    id,
    origin: MeasureOrigin.Custom,
    name,
    description,
    version,
    hasReadings,
    dimension: quantity.dimension,
    canonicalUnit: quantity.canonicalUnit,
    precision: quantity.precision,
    limits: { min: inCanonical(quantity.limits.min), max: inCanonical(quantity.limits.max) },
    minChartSpan: inCanonical(quantity.minChartSpan),
    scale: null,
  };
}
