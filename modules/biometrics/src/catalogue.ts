import { Dimension, type Quantity, type UnitOf } from "@wellkin/core";
import type { BiometricsMessages } from "../messages.ts";

/** A plausible range in the canonical unit; checked only when a value is written or changed. */
export interface Limits {
  min: number;
  max: number;
}

/**
 * A standard measure's fixed category (spec #51 "Measures and definitions"), in catalogue order.
 * Each has a name message `modules.biometrics.category.<category>`.
 */
export const MeasureCategory = {
  General: "general",
  BodyCircumference: "body-circumference",
  BodyComposition: "body-composition",
  Cardiovascular: "cardiovascular",
  Respiratory: "respiratory",
  GeneralPhysiological: "general-physiological",
  /** Calculated from other measures (`derived.ts`); never recorded. */
  Derived: "derived",
} as const;
export type MeasureCategory = (typeof MeasureCategory)[keyof typeof MeasureCategory];

/**
 * A standard measure's entry in the code catalogue. Its stored measure definition (glossary) is
 * synced from it on migrate.
 */
export interface CatalogueMeasure<Id extends string, D extends Dimension> {
  /** Stable, kebab-case; behaviour keys on it, never on the display name. */
  id: Id;
  nameKey: keyof BiometricsMessages;
  /** What the measure is, descriptively: never what a value of it means for the user. */
  descriptionKey: keyof BiometricsMessages;
  category: MeasureCategory;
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

/** A body circumference: centimetres, shown to a millimetre or a quarter inch. */
type CircumferenceId =
  | "neck"
  | "chest"
  | "waist"
  | "hips"
  | "upper-arm"
  | "forearm"
  | "thigh"
  | "calf";

function circumference<const Id extends CircumferenceId>(
  id: Id,
  limits: Limits,
): CatalogueMeasure<Id, typeof Dimension.Length> {
  return measure({
    id,
    nameKey: `modules.biometrics.measure.${id}`,
    descriptionKey: `modules.biometrics.measure.${id}.description`,
    category: MeasureCategory.BodyCircumference,
    dimension: Dimension.Length,
    canonicalUnit: "cm",
    precision: { cm: 0.1, in: 0.25 },
    limits,
    minChartSpan: 2,
  });
}

/**
 * The measure catalogue (requirements BIO-002): code-defined and fixed, grouped by category in
 * category order. Weight leads, so the biometrics page still opens on it. Adding a measure is one
 * entry here plus its name and description messages; no schema migration and no UI code. Limits
 * reject only impossible values, never unusual ones.
 */
export const MEASURES = [
  measure({
    id: "weight",
    nameKey: "modules.biometrics.measure.weight",
    descriptionKey: "modules.biometrics.measure.weight.description",
    category: MeasureCategory.General,
    dimension: Dimension.Mass,
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: 20, max: 400 },
    minChartSpan: 2,
  }),
  measure({
    id: "height",
    nameKey: "modules.biometrics.measure.height",
    descriptionKey: "modules.biometrics.measure.height.description",
    category: MeasureCategory.General,
    dimension: Dimension.Length,
    canonicalUnit: "cm",
    precision: { cm: 0.1, in: 0.25 },
    limits: { min: 40, max: 275 },
    minChartSpan: 2,
  }),
  circumference("neck", { min: 15, max: 100 }),
  circumference("chest", { min: 40, max: 250 }),
  circumference("waist", { min: 40, max: 250 }),
  circumference("hips", { min: 40, max: 250 }),
  circumference("upper-arm", { min: 10, max: 100 }),
  circumference("forearm", { min: 10, max: 80 }),
  circumference("thigh", { min: 20, max: 150 }),
  circumference("calf", { min: 15, max: 100 }),
  measure({
    id: "body-fat",
    nameKey: "modules.biometrics.measure.body-fat",
    descriptionKey: "modules.biometrics.measure.body-fat.description",
    category: MeasureCategory.BodyComposition,
    dimension: Dimension.Percent,
    canonicalUnit: "percent",
    precision: { percent: 0.1 },
    limits: { min: 0, max: 100 },
    minChartSpan: 1,
  }),
  measure({
    id: "muscle-mass",
    nameKey: "modules.biometrics.measure.muscle-mass",
    descriptionKey: "modules.biometrics.measure.muscle-mass.description",
    category: MeasureCategory.BodyComposition,
    dimension: Dimension.Mass,
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: 5, max: 300 },
    minChartSpan: 2,
  }),
  measure({
    id: "lean-body-mass",
    nameKey: "modules.biometrics.measure.lean-body-mass",
    descriptionKey: "modules.biometrics.measure.lean-body-mass.description",
    category: MeasureCategory.BodyComposition,
    dimension: Dimension.Mass,
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: 10, max: 300 },
    minChartSpan: 2,
  }),
  measure({
    id: "body-water",
    nameKey: "modules.biometrics.measure.body-water",
    descriptionKey: "modules.biometrics.measure.body-water.description",
    category: MeasureCategory.BodyComposition,
    dimension: Dimension.Percent,
    canonicalUnit: "percent",
    precision: { percent: 0.1 },
    limits: { min: 0, max: 100 },
    minChartSpan: 1,
  }),
  measure({
    id: "resting-heart-rate",
    nameKey: "modules.biometrics.measure.resting-heart-rate",
    descriptionKey: "modules.biometrics.measure.resting-heart-rate.description",
    category: MeasureCategory.Cardiovascular,
    dimension: Dimension.HeartRate,
    canonicalUnit: "bpm",
    precision: { bpm: 1 },
    limits: { min: 20, max: 250 },
    minChartSpan: 5,
  }),
  // Systolic and diastolic are separate measures, so each is charted and used in goals alone.
  measure({
    id: "systolic-blood-pressure",
    nameKey: "modules.biometrics.measure.systolic-blood-pressure",
    descriptionKey: "modules.biometrics.measure.systolic-blood-pressure.description",
    category: MeasureCategory.Cardiovascular,
    dimension: Dimension.Pressure,
    canonicalUnit: "mmHg",
    precision: { mmHg: 1 },
    limits: { min: 40, max: 300 },
    minChartSpan: 10,
  }),
  measure({
    id: "diastolic-blood-pressure",
    nameKey: "modules.biometrics.measure.diastolic-blood-pressure",
    descriptionKey: "modules.biometrics.measure.diastolic-blood-pressure.description",
    category: MeasureCategory.Cardiovascular,
    dimension: Dimension.Pressure,
    canonicalUnit: "mmHg",
    precision: { mmHg: 1 },
    limits: { min: 20, max: 200 },
    minChartSpan: 10,
  }),
  measure({
    id: "heart-rate-variability",
    nameKey: "modules.biometrics.measure.heart-rate-variability",
    descriptionKey: "modules.biometrics.measure.heart-rate-variability.description",
    category: MeasureCategory.Cardiovascular,
    dimension: Dimension.Time,
    canonicalUnit: "ms",
    precision: { ms: 1 },
    limits: { min: 1, max: 500 },
    minChartSpan: 10,
  }),
  measure({
    id: "resting-respiratory-rate",
    nameKey: "modules.biometrics.measure.resting-respiratory-rate",
    descriptionKey: "modules.biometrics.measure.resting-respiratory-rate.description",
    category: MeasureCategory.Respiratory,
    dimension: Dimension.RespiratoryRate,
    canonicalUnit: "breaths-per-min",
    precision: { "breaths-per-min": 0.1 },
    limits: { min: 2, max: 80 },
    minChartSpan: 2,
  }),
  measure({
    id: "blood-oxygen-saturation",
    nameKey: "modules.biometrics.measure.blood-oxygen-saturation",
    descriptionKey: "modules.biometrics.measure.blood-oxygen-saturation.description",
    category: MeasureCategory.Respiratory,
    dimension: Dimension.Percent,
    canonicalUnit: "percent",
    precision: { percent: 1 },
    limits: { min: 50, max: 100 },
    minChartSpan: 2,
  }),
  measure({
    id: "body-temperature",
    nameKey: "modules.biometrics.measure.body-temperature",
    descriptionKey: "modules.biometrics.measure.body-temperature.description",
    category: MeasureCategory.GeneralPhysiological,
    dimension: Dimension.Temperature,
    canonicalUnit: "celsius",
    precision: { celsius: 0.1, fahrenheit: 0.1 },
    limits: { min: 30, max: 45 },
    minChartSpan: 1,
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

/** Each measure is the metric `modules.biometrics.<measure>` (spec #21 "Metrics"). */
export const metricIdOf = (measureId: string) => `modules.biometrics.${measureId}`;

/**
 * Whether a measure comes from the catalogue or a user made it (ADR 0007): derived from whether the
 * measure has an owner, never stored.
 */
export const MeasureOrigin = { Standard: "standard", Custom: "custom" } as const;
export type MeasureOrigin = (typeof MeasureOrigin)[keyof typeof MeasureOrigin];

/** How `listMeasures` describes a measure: dimensioned values as canonical-unit quantities. */
export interface MeasureDescription {
  id: MeasureId;
  origin: MeasureOrigin;
  category: MeasureCategory;
  nameKey: string;
  descriptionKey: string;
  /** Whether the caller has a live reading of it, under any definition. */
  hasReadings: boolean;
  dimension: Dimension;
  canonicalUnit: string;
  precision: Readonly<Record<string, number>>;
  limits: { min: Quantity; max: Quantity };
  minChartSpan: Quantity;
}

export function describeMeasure(
  entry: ConfiguredMeasure,
  hasReadings: boolean,
): MeasureDescription {
  const inCanonical = (value: number): Quantity => ({ value, unit: entry.canonicalUnit });
  return {
    id: entry.id,
    origin: MeasureOrigin.Standard,
    category: entry.category,
    nameKey: entry.nameKey,
    descriptionKey: entry.descriptionKey,
    hasReadings,
    dimension: entry.dimension,
    canonicalUnit: entry.canonicalUnit,
    precision: entry.precision,
    limits: { min: inCanonical(entry.limits.min), max: inCanonical(entry.limits.max) },
    minChartSpan: inCanonical(entry.minChartSpan),
  };
}
