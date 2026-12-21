import {
  type DefaultDisplayUnitOf,
  Dimension,
  type Quantity,
  type ScaleBounds,
  scaleUnit,
  type Unit,
  type UnitOf,
  type ValueUnit,
} from "@wellkin/core";
import type { BiometricsMessages } from "../messages.ts";

/** A plausible range in the canonical unit; checked only when a value is written or changed. */
export interface Limits {
  min: number;
  max: number;
}

/**
 * A standard measurement's fixed category, in catalogue order. Each has a name message
 * `modules.biometrics.category.<category>`.
 */
export const MeasurementCategory = {
  General: "general",
  BodyCircumference: "body-circumference",
  BodyComposition: "body-composition",
  Cardiovascular: "cardiovascular",
  Respiratory: "respiratory",
  GeneralPhysiological: "general-physiological",
  Subjective: "subjective",
  /** Calculated from other measurements (`derived.ts`); never recorded. */
  Derived: "derived",
} as const;
export type MeasurementCategory = (typeof MeasurementCategory)[keyof typeof MeasurementCategory];

/**
 * A standard measurement's entry in the code catalogue. Its stored measurement definition (glossary) is
 * synced from it on migrate.
 */
export interface CatalogueMeasurement<Id extends string, D extends Dimension> {
  /** Stable, kebab-case; behaviour keys on it, never on the display name. */
  id: Id;
  nameKey: keyof BiometricsMessages;
  /** What the measurement is, descriptively: never what a value of it means for the user. */
  descriptionKey: keyof BiometricsMessages;
  category: MeasurementCategory;
  dimension: D;
  /** What readings are stored in. Never changes: a different unit means a new measurement id. */
  canonicalUnit: UnitOf<D>;
  /** Display step per unit the measurement is shown in; never applied to stored values. */
  precision: Readonly<Record<DefaultDisplayUnitOf<D>, number>>;
  /** Defaults; the deployment may override them (`BiometricsConfig`). */
  limits: Limits;
  /** The smallest y-axis span a chart of the measurement shows, in the canonical unit. */
  minChartSpan: number;
}

/**
 * A standard measurement rated on a bounded scale: whole numbers from `scale.min` to `scale.max`, each
 * end labelled with what it means, so the direction of the scale is unambiguous.
 */
export interface CatalogueScale<Id extends string> {
  id: Id;
  nameKey: keyof BiometricsMessages;
  descriptionKey: keyof BiometricsMessages;
  category: MeasurementCategory;
  /** Never changes: different bounds mean a new measurement id. */
  scale: ScaleBounds;
  lowLabelKey: keyof BiometricsMessages;
  highLabelKey: keyof BiometricsMessages;
}

/** A catalogue quantity of any dimension, its precision keyed by that dimension's units. */
export type AnyCatalogueQuantity = {
  [D in Dimension]: CatalogueMeasurement<string, D>;
}[Dimension];

/** Any catalogue entry: a quantity, or a measurement rated on a scale. */
export type AnyCatalogueMeasurement = AnyCatalogueQuantity | CatalogueScale<string>;

export function isScale<M extends { canonicalUnit: Unit } | { scale: ScaleBounds }>(
  entry: M,
): entry is Extract<M, { scale: ScaleBounds }> {
  return "scale" in entry;
}

/** The unit an entry's readings are stored in: a quantity's canonical unit, or its scale's. */
export function catalogueUnit(entry: { canonicalUnit: Unit } | { scale: ScaleBounds }): ValueUnit {
  return isScale(entry) ? scaleUnit(entry.scale) : entry.canonicalUnit;
}

function measurement<const Id extends string, D extends Dimension>(
  entry: CatalogueMeasurement<Id, D>,
): CatalogueMeasurement<Id, D> {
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
): CatalogueMeasurement<Id, typeof Dimension.Length> {
  return measurement({
    id,
    nameKey: `modules.biometrics.measurement.${id}`,
    descriptionKey: `modules.biometrics.measurement.${id}.description`,
    category: MeasurementCategory.BodyCircumference,
    dimension: Dimension.Length,
    canonicalUnit: "cm",
    precision: { cm: 0.1, in: 0.25 },
    limits,
    minChartSpan: 2,
  });
}

type SubjectiveId = "energy" | "fatigue" | "soreness" | "pain" | "perceived-stress";

/** A subjective rating, 0 (none) to 10 (`highLabelKey`), in the Subjective category. */
function subjective<const Id extends SubjectiveId>(
  id: Id,
  highLabelKey: keyof BiometricsMessages,
): CatalogueScale<Id> {
  return {
    id,
    nameKey: `modules.biometrics.measurement.${id}`,
    descriptionKey: `modules.biometrics.measurement.${id}.description`,
    category: MeasurementCategory.Subjective,
    scale: { min: 0, max: 10 },
    lowLabelKey: "modules.biometrics.scale.none",
    highLabelKey,
  };
}

/**
 * The measurement catalogue: code-defined and fixed, grouped by category in category order. Weight
 * leads, so the biometrics page still opens on it. Adding a measurement is one entry here plus its name
 * and description messages; no schema migration and no UI code. Limits reject only impossible
 * values, never unusual ones.
 */
export const MEASUREMENTS = [
  measurement({
    id: "weight",
    nameKey: "modules.biometrics.measurement.weight",
    descriptionKey: "modules.biometrics.measurement.weight.description",
    category: MeasurementCategory.General,
    dimension: Dimension.Mass,
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: 20, max: 400 },
    minChartSpan: 2,
  }),
  measurement({
    id: "height",
    nameKey: "modules.biometrics.measurement.height",
    descriptionKey: "modules.biometrics.measurement.height.description",
    category: MeasurementCategory.General,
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
  measurement({
    id: "body-fat",
    nameKey: "modules.biometrics.measurement.body-fat",
    descriptionKey: "modules.biometrics.measurement.body-fat.description",
    category: MeasurementCategory.BodyComposition,
    dimension: Dimension.Percent,
    canonicalUnit: "percent",
    precision: { percent: 0.1 },
    limits: { min: 0, max: 100 },
    minChartSpan: 1,
  }),
  measurement({
    id: "muscle-mass",
    nameKey: "modules.biometrics.measurement.muscle-mass",
    descriptionKey: "modules.biometrics.measurement.muscle-mass.description",
    category: MeasurementCategory.BodyComposition,
    dimension: Dimension.Mass,
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: 5, max: 300 },
    minChartSpan: 2,
  }),
  measurement({
    id: "lean-body-mass",
    nameKey: "modules.biometrics.measurement.lean-body-mass",
    descriptionKey: "modules.biometrics.measurement.lean-body-mass.description",
    category: MeasurementCategory.BodyComposition,
    dimension: Dimension.Mass,
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: 10, max: 300 },
    minChartSpan: 2,
  }),
  measurement({
    id: "body-water",
    nameKey: "modules.biometrics.measurement.body-water",
    descriptionKey: "modules.biometrics.measurement.body-water.description",
    category: MeasurementCategory.BodyComposition,
    dimension: Dimension.Percent,
    canonicalUnit: "percent",
    precision: { percent: 0.1 },
    limits: { min: 0, max: 100 },
    minChartSpan: 1,
  }),
  measurement({
    id: "resting-heart-rate",
    nameKey: "modules.biometrics.measurement.resting-heart-rate",
    descriptionKey: "modules.biometrics.measurement.resting-heart-rate.description",
    category: MeasurementCategory.Cardiovascular,
    dimension: Dimension.HeartRate,
    canonicalUnit: "bpm",
    precision: { bpm: 1 },
    limits: { min: 20, max: 250 },
    minChartSpan: 5,
  }),
  // Systolic and diastolic are separate measurements, so each is charted and used in goals alone.
  measurement({
    id: "systolic-blood-pressure",
    nameKey: "modules.biometrics.measurement.systolic-blood-pressure",
    descriptionKey: "modules.biometrics.measurement.systolic-blood-pressure.description",
    category: MeasurementCategory.Cardiovascular,
    dimension: Dimension.Pressure,
    canonicalUnit: "mmHg",
    precision: { mmHg: 1 },
    limits: { min: 40, max: 300 },
    minChartSpan: 10,
  }),
  measurement({
    id: "diastolic-blood-pressure",
    nameKey: "modules.biometrics.measurement.diastolic-blood-pressure",
    descriptionKey: "modules.biometrics.measurement.diastolic-blood-pressure.description",
    category: MeasurementCategory.Cardiovascular,
    dimension: Dimension.Pressure,
    canonicalUnit: "mmHg",
    precision: { mmHg: 1 },
    limits: { min: 20, max: 200 },
    minChartSpan: 10,
  }),
  measurement({
    id: "heart-rate-variability",
    nameKey: "modules.biometrics.measurement.heart-rate-variability",
    descriptionKey: "modules.biometrics.measurement.heart-rate-variability.description",
    category: MeasurementCategory.Cardiovascular,
    dimension: Dimension.Time,
    canonicalUnit: "ms",
    precision: { ms: 1 },
    limits: { min: 1, max: 500 },
    minChartSpan: 10,
  }),
  measurement({
    id: "resting-respiratory-rate",
    nameKey: "modules.biometrics.measurement.resting-respiratory-rate",
    descriptionKey: "modules.biometrics.measurement.resting-respiratory-rate.description",
    category: MeasurementCategory.Respiratory,
    dimension: Dimension.RespiratoryRate,
    canonicalUnit: "breaths-per-min",
    precision: { "breaths-per-min": 0.1 },
    limits: { min: 2, max: 80 },
    minChartSpan: 2,
  }),
  measurement({
    id: "blood-oxygen-saturation",
    nameKey: "modules.biometrics.measurement.blood-oxygen-saturation",
    descriptionKey: "modules.biometrics.measurement.blood-oxygen-saturation.description",
    category: MeasurementCategory.Respiratory,
    dimension: Dimension.Percent,
    canonicalUnit: "percent",
    precision: { percent: 1 },
    limits: { min: 50, max: 100 },
    minChartSpan: 2,
  }),
  measurement({
    id: "body-temperature",
    nameKey: "modules.biometrics.measurement.body-temperature",
    descriptionKey: "modules.biometrics.measurement.body-temperature.description",
    category: MeasurementCategory.GeneralPhysiological,
    dimension: Dimension.Temperature,
    canonicalUnit: "celsius",
    precision: { celsius: 0.1, fahrenheit: 0.1 },
    limits: { min: 30, max: 45 },
    minChartSpan: 1,
  }),
  subjective("energy", "modules.biometrics.scale.veryHigh"),
  subjective("fatigue", "modules.biometrics.scale.worstImaginable"),
  subjective("soreness", "modules.biometrics.scale.worstImaginable"),
  subjective("pain", "modules.biometrics.scale.worstImaginable"),
  subjective("perceived-stress", "modules.biometrics.scale.worstImaginable"),
] as const satisfies readonly AnyCatalogueMeasurement[];

export type MeasurementId = (typeof MEASUREMENTS)[number]["id"];
/** A catalogue quantity's id: the measurements whose limits a deployment may configure. */
export type QuantityMeasurementId = Exclude<
  (typeof MEASUREMENTS)[number],
  CatalogueScale<string>
>["id"];

export interface BiometricsConfig {
  /** Replaces a quantity measurement's default limits, in its canonical unit. */
  limits?: Partial<Record<QuantityMeasurementId, Limits>>;
}

/** A catalogue measurement as this deployment configures it. */
export type ConfiguredMeasurement = AnyCatalogueMeasurement & { id: MeasurementId };
export type ConfiguredQuantity = AnyCatalogueQuantity & { id: QuantityMeasurementId };

/** The catalogue with the config's limits applied. Throws on limits that admit no value. */
export function configuredMeasurements(
  config: BiometricsConfig = {},
): readonly ConfiguredMeasurement[] {
  return MEASUREMENTS.map((entry): ConfiguredMeasurement => {
    if (isScale(entry)) return entry;
    const limits = config.limits?.[entry.id] ?? entry.limits;
    if (!(limits.min < limits.max)) {
      throw new Error(`Limits for measurement ${entry.id} must have min below max`);
    }
    return { ...entry, limits };
  });
}

/** Each measurement is the metric `modules.biometrics.<measurement>` (spec #21 "Metrics"). */
export const metricIdOf = (measurementId: string) => `modules.biometrics.${measurementId}`;

/**
 * Whether a measurement comes from the catalogue or a user made it (ADR 0007): derived from whether the
 * measurement has an owner, never stored.
 */
export const MeasurementOrigin = { Standard: "standard", Custom: "custom" } as const;
export type MeasurementOrigin = (typeof MeasurementOrigin)[keyof typeof MeasurementOrigin];

/**
 * How `listMeasurements` describes a standard measurement, in the shape core lists metrics in: a quantity's
 * dimensioned values as canonical-unit quantities; a scale with no dimension, its unit
 * `scale:<min>-<max>`, its bounds as limits and its end labels.
 */
export interface MeasurementDescription {
  id: MeasurementId;
  origin: typeof MeasurementOrigin.Standard;
  category: MeasurementCategory;
  nameKey: string;
  descriptionKey: string;
  /** Whether the user has a live reading of it, under any definition. */
  hasReadings: boolean;
  /** Whether the user has a live reading of it under a definition other than the current one. */
  hasEarlierReadings: boolean;
  /** The id of its current measurement definition. */
  definition: string;
  dimension: Dimension | null;
  canonicalUnit: string;
  precision: Readonly<Record<string, number>>;
  limits: { min: Quantity; max: Quantity };
  minChartSpan: Quantity;
  scale: (ScaleBounds & { lowLabelKey: string | null; highLabelKey: string | null }) | null;
}

export function describeMeasurement(
  entry: ConfiguredMeasurement,
  presence: { hasReadings: boolean; hasEarlierReadings: boolean },
  definition: string,
): MeasurementDescription {
  const unit = catalogueUnit(entry);
  const inUnit = (value: number): Quantity => ({ value, unit });
  const about = {
    id: entry.id,
    origin: MeasurementOrigin.Standard,
    category: entry.category,
    nameKey: entry.nameKey,
    descriptionKey: entry.descriptionKey,
    ...presence,
    definition,
  };
  if (isScale(entry)) {
    const { min, max } = entry.scale;
    return {
      ...about,
      dimension: null,
      canonicalUnit: unit,
      precision: { [unit]: 1 },
      limits: { min: inUnit(min), max: inUnit(max) },
      minChartSpan: inUnit(max - min),
      scale: { min, max, lowLabelKey: entry.lowLabelKey, highLabelKey: entry.highLabelKey },
    };
  }
  return {
    ...about,
    dimension: entry.dimension,
    canonicalUnit: unit,
    precision: entry.precision,
    limits: { min: inUnit(entry.limits.min), max: inUnit(entry.limits.max) },
    minChartSpan: inUnit(entry.minChartSpan),
    scale: null,
  };
}
