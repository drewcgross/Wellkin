import {
  type DefaultDisplayUnitOf,
  Dimension,
  type Quantity,
  type UnitOf,
  type ValueUnit,
} from "@wellkin/core";
import type { BiometricsMessages } from "../messages.ts";
import {
  catalogueUnit,
  type Limits,
  MEASUREMENTS,
  MeasurementCategory,
  type MeasurementDescription,
  type MeasurementId,
  MeasurementOrigin,
} from "./catalogue.ts";

// Derived measurements (glossary): calculated on demand from other measurements' readings, never stored and
// never recorded. There is no health classification.

export type DerivedMeasurementId = "bmi" | "waist-to-height" | "waist-to-hip";

/** A derived measurement's entry in the code catalogue. */
export interface DerivedMeasurement<D extends Dimension = Dimension> {
  /** Stable, kebab-case, distinct from every recorded measurement's id. */
  id: DerivedMeasurementId;
  nameKey: keyof BiometricsMessages;
  /** What the measurement is, descriptively: never what a value of it means for the user. */
  descriptionKey: keyof BiometricsMessages;
  category: typeof MeasurementCategory.Derived;
  dimension: D;
  canonicalUnit: UnitOf<D>;
  /** Display step per unit the measurement is shown in; never applied to values. */
  precision: Readonly<Record<DefaultDisplayUnitOf<D>, number>>;
  /** The range a goal's target must fall within; values themselves are never checked. */
  limits: Limits;
  /** The smallest y-axis span a chart of the measurement shows, in the canonical unit. */
  minChartSpan: number;
  /** The recorded measurements it is calculated from, in `calculate`'s argument order. */
  inputs: readonly MeasurementId[];
  /** The value from one reading of each input, each in its canonical unit, in `inputs` order. */
  calculate: (values: readonly number[]) => number;
}

/** A derived measurement of any dimension, its precision keyed by that dimension's units. */
export type AnyDerivedMeasurement = { [D in Dimension]: DerivedMeasurement<D> }[Dimension];

function derivedMeasurement<D extends Dimension>(
  entry: DerivedMeasurement<D>,
): DerivedMeasurement<D> {
  return entry;
}

const at = (values: readonly number[], index: number): number => {
  const value = values[index];
  if (value === undefined) throw new Error(`A derived measurement is missing input ${index}`);
  return value;
};

/**
 * The derived measurements. Inputs' limits keep every divisor positive, so a value always exists once
 * every input has a reading.
 */
export const DERIVED_MEASUREMENTS: readonly AnyDerivedMeasurement[] = [
  derivedMeasurement({
    id: "bmi",
    nameKey: "modules.biometrics.measurement.bmi",
    descriptionKey: "modules.biometrics.measurement.bmi.description",
    category: MeasurementCategory.Derived,
    dimension: Dimension.BodyMassIndex,
    canonicalUnit: "kg-per-m2",
    precision: { "kg-per-m2": 0.1 },
    limits: { min: 5, max: 150 },
    minChartSpan: 1,
    inputs: ["weight", "height"],
    // Weight in kg over height in metres squared; height is stored in centimetres.
    calculate: (values) => at(values, 0) / (at(values, 1) / 100) ** 2,
  }),
  derivedMeasurement({
    id: "waist-to-height",
    nameKey: "modules.biometrics.measurement.waist-to-height",
    descriptionKey: "modules.biometrics.measurement.waist-to-height.description",
    category: MeasurementCategory.Derived,
    dimension: Dimension.Ratio,
    canonicalUnit: "ratio",
    precision: { ratio: 0.01 },
    limits: { min: 0.1, max: 3 },
    minChartSpan: 0.05,
    inputs: ["waist", "height"],
    calculate: (values) => at(values, 0) / at(values, 1),
  }),
  derivedMeasurement({
    id: "waist-to-hip",
    nameKey: "modules.biometrics.measurement.waist-to-hip",
    descriptionKey: "modules.biometrics.measurement.waist-to-hip.description",
    category: MeasurementCategory.Derived,
    dimension: Dimension.Ratio,
    canonicalUnit: "ratio",
    precision: { ratio: 0.01 },
    limits: { min: 0.1, max: 3 },
    minChartSpan: 0.05,
    inputs: ["waist", "hips"],
    calculate: (values) => at(values, 0) / at(values, 1),
  }),
];

const DERIVED_IDS = new Set<string>(DERIVED_MEASUREMENTS.map(({ id }) => id));

/** The derived measurement with `id`, if it is one. */
export function derivedMeasurementOf(id: string): AnyDerivedMeasurement | undefined {
  return DERIVED_MEASUREMENTS.find((entry) => entry.id === id);
}

/**
 * Whether a measurement can have readings recorded, in a recording or a check-in: every measurement but a
 * derived one. A recordable measurement has a current definition; a derived measurement has none.
 */
export function isRecordable(measurementId: string): boolean {
  return !DERIVED_IDS.has(measurementId);
}

/**
 * How `listMeasurements` tells recorded and derived measurements apart: whether readings of it can be
 * recorded, and the measurements it is calculated from (none for a recorded measurement).
 */
export interface Derivation {
  recordable: boolean;
  inputs: MeasurementId[];
}

/** A recorded measurement's derivation: recordable, from nothing. */
export const RECORDED: Readonly<Derivation> = { recordable: true, inputs: [] };

/**
 * How `listMeasurements` describes a derived measurement: as a standard one, plus its inputs.
 * `hasReadings` says the user has a reading of every input, so the measurement has a value. It has
 * no definition of its own: it is calculated, never recorded under one.
 */
export function describeDerivedMeasurement(
  entry: AnyDerivedMeasurement,
  hasReadings: boolean,
): Omit<MeasurementDescription, "id" | "category" | "definition"> &
  Derivation & {
    id: DerivedMeasurementId;
    category: typeof MeasurementCategory.Derived;
    definition: null;
  } {
  const inCanonical = (value: number): Quantity => ({ value, unit: entry.canonicalUnit });
  return {
    id: entry.id,
    origin: MeasurementOrigin.Standard,
    category: entry.category,
    nameKey: entry.nameKey,
    descriptionKey: entry.descriptionKey,
    hasReadings,
    hasEarlierReadings: false,
    definition: null,
    dimension: entry.dimension,
    canonicalUnit: entry.canonicalUnit,
    precision: entry.precision,
    limits: { min: inCanonical(entry.limits.min), max: inCanonical(entry.limits.max) },
    minChartSpan: inCanonical(entry.minChartSpan),
    scale: null,
    recordable: false,
    inputs: [...entry.inputs],
  };
}

/** An input's reading: its value in the input's canonical unit and its recording's time. */
export interface InputReading {
  id: string;
  takenAt: Date;
  value: number;
}

/** A derived value, with the collection time of the input reading each was calculated from. */
export interface DerivedValue {
  /** When the value came to be: its newest input reading's time. */
  takenAt: Date;
  value: number;
  inputs: { measurement: MeasurementId; takenAt: Date }[];
}

/** Readings are ordered by collection time, then id, as "latest" is everywhere. */
const byTime = (a: InputReading, b: InputReading) =>
  a.takenAt.getTime() - b.takenAt.getTime() || a.id.localeCompare(b.id);

function valueOf(
  measurement: AnyDerivedMeasurement,
  latest: readonly (InputReading | undefined)[],
): DerivedValue | undefined {
  const used: { measurement: MeasurementId; reading: InputReading }[] = [];
  for (const [index, input] of measurement.inputs.entries()) {
    const reading = latest[index];
    // Missing input information is never assumed: no value, rather than zero.
    if (!reading) return undefined;
    used.push({ measurement: input, reading });
  }
  return {
    takenAt: new Date(Math.max(...used.map(({ reading }) => reading.takenAt.getTime()))),
    value: measurement.calculate(used.map(({ reading }) => reading.value)),
    inputs: used.map(({ measurement: input, reading }) => ({
      measurement: input,
      takenAt: reading.takenAt,
    })),
  };
}

/**
 * `measurement`'s value at `time`: each input's latest reading at or before it, however old. Without
 * `time`, each input's latest reading. Undefined while an input has no such reading.
 */
export function derivedValueAt(
  measurement: AnyDerivedMeasurement,
  readingsByInput: ReadonlyMap<string, readonly InputReading[]>,
  time?: Date,
): DerivedValue | undefined {
  return valueOf(measurement, latestAt(measurement, readingsByInput, time));
}

/** An input of a derived value: its latest reading's value and time, or null for both. */
export interface DerivedInput {
  measurement: MeasurementId;
  /** In the input's canonical unit. */
  value: { value: number; unit: ValueUnit } | null;
  takenAt: Date | null;
}

/**
 * Each of `measurement`'s inputs, in order, with its latest reading at or before `time` (or its latest),
 * however old: what a derived value at that time is calculated from.
 */
export function derivedInputsAt(
  measurement: AnyDerivedMeasurement,
  readingsByInput: ReadonlyMap<string, readonly InputReading[]>,
  time?: Date,
): DerivedInput[] {
  const latest = latestAt(measurement, readingsByInput, time);
  return measurement.inputs.map((input, index) => {
    const reading = latest[index];
    return {
      measurement: input,
      value: reading ? { value: reading.value, unit: inputUnit(input) } : null,
      takenAt: reading?.takenAt ?? null,
    };
  });
}

const latestAt = (
  measurement: AnyDerivedMeasurement,
  readingsByInput: ReadonlyMap<string, readonly InputReading[]>,
  time: Date | undefined,
) =>
  measurement.inputs.map((input) =>
    (readingsByInput.get(input) ?? [])
      .filter(({ takenAt }) => time === undefined || takenAt.getTime() <= time.getTime())
      .toSorted(byTime)
      .at(-1),
  );

function inputUnit(input: MeasurementId): ValueUnit {
  const entry = MEASUREMENTS.find(({ id }) => id === input);
  if (!entry) throw new Error(`A derived measurement's input ${input} is not in the catalogue`);
  return catalogueUnit(entry);
}

/**
 * `measurement`'s values over time, oldest first: a point at each input reading's time, once every
 * input has a reading. Readings at one instant make one point.
 */
export function derivedSeries(
  measurement: AnyDerivedMeasurement,
  readingsByInput: ReadonlyMap<string, readonly InputReading[]>,
): DerivedValue[] {
  const events = measurement.inputs
    .flatMap((input, index) =>
      (readingsByInput.get(input) ?? []).map((reading) => ({ index, reading })),
    )
    .toSorted((a, b) => byTime(a.reading, b.reading));
  const latest: (InputReading | undefined)[] = measurement.inputs.map(() => undefined);
  const series: DerivedValue[] = [];
  events.forEach(({ index, reading }, position) => {
    latest[index] = reading;
    // Every reading at this instant counts before its point is made.
    if (events[position + 1]?.reading.takenAt.getTime() === reading.takenAt.getTime()) return;
    const point = valueOf(measurement, latest);
    if (point) series.push(point);
  });
  return series;
}
