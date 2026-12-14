import { Dimension, type Quantity, type UnitOf } from "@wellkin/core";
import type { BiometricsMessages } from "../messages.ts";

/** A plausible range in the canonical unit; checked only when a value is written or changed. */
export interface Limits {
  min: number;
  max: number;
}

/**
 * A standard measure's entry in the code catalogue. Its stored measure definition (glossary) is
 * synced from it on migrate.
 */
export interface CatalogueMeasure<Id extends string, D extends Dimension> {
  /** Stable, kebab-case; behaviour keys on it, never on the display name. */
  id: Id;
  nameKey: keyof BiometricsMessages;
  dimension: D;
  /** What readings are stored in. Never changes: a different unit means a new measure id. */
  canonicalUnit: UnitOf<D>;
  /** Display step per unit the measure is shown in; never applied to stored values. */
  precision: Readonly<Record<UnitOf<D>, number>>;
  /** Defaults; the deployment may override them (`BiometricsConfig`). */
  limits: Limits;
  /** The smallest y-axis span a chart of the measure shows, in the canonical unit. */
  minChartSpan: number;
}

/** A catalogue entry of any dimension, its precision keyed by that dimension's units. */
export type AnyCatalogueMeasure = {
  [D in Dimension]: CatalogueMeasure<string, D>;
}[Dimension];

function measure<const Id extends string, D extends Dimension>(
  entry: CatalogueMeasure<Id, D>,
): CatalogueMeasure<Id, D> {
  return entry;
}

/**
 * The measure catalogue (spec #21 "Biometrics module"): code-defined and fixed. Adding a measure
 * is one entry here plus its name message; no schema migration and no UI code.
 */
export const MEASURES = [
  measure({
    id: "weight",
    nameKey: "modules.biometrics.measure.weight",
    dimension: Dimension.Mass,
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: 20, max: 400 },
    minChartSpan: 2,
  }),
  measure({
    id: "body-fat",
    nameKey: "modules.biometrics.measure.body-fat",
    dimension: Dimension.Percent,
    canonicalUnit: "percent",
    precision: { percent: 0.1 },
    limits: { min: 0, max: 100 },
    minChartSpan: 1,
  }),
  measure({
    id: "waist",
    nameKey: "modules.biometrics.measure.waist",
    dimension: Dimension.Length,
    canonicalUnit: "cm",
    precision: { cm: 0.1, in: 0.25 },
    limits: { min: 40, max: 250 },
    minChartSpan: 2,
  }),
] as const satisfies readonly AnyCatalogueMeasure[];

export type MeasureId = (typeof MEASURES)[number]["id"];

export interface BiometricsConfig {
  /** Replaces a measure's default limits, in its canonical unit. */
  limits?: Partial<Record<MeasureId, Limits>>;
}

/** A catalogue measure as this deployment configures it. */
export type ConfiguredMeasure = AnyCatalogueMeasure & { id: MeasureId };

/** The catalogue with the config's limits applied. Throws on limits that admit no value. */
export function configuredMeasures(config: BiometricsConfig = {}): readonly ConfiguredMeasure[] {
  return MEASURES.map((entry) => {
    const limits = config.limits?.[entry.id] ?? entry.limits;
    if (!(limits.min < limits.max)) {
      throw new Error(`Limits for measure ${entry.id} must have min below max`);
    }
    return { ...entry, limits };
  });
}

/** How `listMeasures` describes a measure: dimensioned values as canonical-unit quantities. */
/** Each measure is the metric `modules.biometrics.<measure>` (spec #21 "Metrics"). */
export const metricIdOf = (measureId: string) => `modules.biometrics.${measureId}`;

export interface MeasureDescription {
  id: MeasureId;
  nameKey: string;
  dimension: Dimension;
  canonicalUnit: string;
  precision: Readonly<Record<string, number>>;
  limits: { min: Quantity; max: Quantity };
  minChartSpan: Quantity;
}

export function describeMeasure(entry: ConfiguredMeasure): MeasureDescription {
  const inCanonical = (value: number): Quantity => ({ value, unit: entry.canonicalUnit });
  return {
    id: entry.id,
    nameKey: entry.nameKey,
    dimension: entry.dimension,
    canonicalUnit: entry.canonicalUnit,
    precision: entry.precision,
    limits: { min: inCanonical(entry.limits.min), max: inCanonical(entry.limits.max) },
    minChartSpan: inCanonical(entry.minChartSpan),
  };
}
