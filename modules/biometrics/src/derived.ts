import { Dimension, type Quantity, type UnitOf, type ValueUnit } from "@wellkin/core";
import type { BiometricsMessages } from "../messages.ts";
import {
  catalogueUnit,
  type Limits,
  MEASURES,
  MeasureCategory,
  type MeasureDescription,
  type MeasureId,
  MeasureOrigin,
} from "./catalogue.ts";

// Derived measures (glossary): calculated on demand from other measures' readings, never stored and
// never recorded. There is no health classification.

export type DerivedMeasureId = "bmi" | "waist-to-height" | "waist-to-hip";

/** A derived measure's entry in the code catalogue. */
export interface DerivedMeasure<D extends Dimension = Dimension> {
  /** Stable, kebab-case, distinct from every recorded measure's id. */
  id: DerivedMeasureId;
  nameKey: keyof BiometricsMessages;
  /** What the measure is, descriptively: never what a value of it means for the user. */
  descriptionKey: keyof BiometricsMessages;
  category: typeof MeasureCategory.Derived;
  dimension: D;
  canonicalUnit: UnitOf<D>;
  /** Display step per unit the measure is shown in; never applied to values. */
  precision: Readonly<Record<UnitOf<D>, number>>;
  /** The range a goal's target must fall within; values themselves are never checked. */
  limits: Limits;
  /** The smallest y-axis span a chart of the measure shows, in the canonical unit. */
  minChartSpan: number;
  /** The recorded measures it is calculated from, in `calculate`'s argument order. */
  inputs: readonly MeasureId[];
  /** The value from one reading of each input, each in its canonical unit, in `inputs` order. */
  calculate: (values: readonly number[]) => number;
}

/** A derived measure of any dimension, its precision keyed by that dimension's units. */
export type AnyDerivedMeasure = { [D in Dimension]: DerivedMeasure<D> }[Dimension];

function derivedMeasure<D extends Dimension>(entry: DerivedMeasure<D>): DerivedMeasure<D> {
  return entry;
}

const at = (values: readonly number[], index: number): number => {
  const value = values[index];
  if (value === undefined) throw new Error(`A derived measure is missing input ${index}`);
  return value;
};

/**
 * The derived measures. Inputs' limits keep every divisor positive, so a value always exists once
 * every input has a reading.
 */
export const DERIVED_MEASURES: readonly AnyDerivedMeasure[] = [
  derivedMeasure({
    id: "bmi",
    nameKey: "modules.biometrics.measure.bmi",
    descriptionKey: "modules.biometrics.measure.bmi.description",
    category: MeasureCategory.Derived,
    dimension: Dimension.BodyMassIndex,
    canonicalUnit: "kg-per-m2",
    precision: { "kg-per-m2": 0.1 },
    limits: { min: 5, max: 150 },
    minChartSpan: 1,
    inputs: ["weight", "height"],
    // Weight in kg over height in metres squared; height is stored in centimetres.
    calculate: (values) => at(values, 0) / (at(values, 1) / 100) ** 2,
  }),
  derivedMeasure({
    id: "waist-to-height",
    nameKey: "modules.biometrics.measure.waist-to-height",
    descriptionKey: "modules.biometrics.measure.waist-to-height.description",
    category: MeasureCategory.Derived,
    dimension: Dimension.Ratio,
    canonicalUnit: "ratio",
    precision: { ratio: 0.01 },
    limits: { min: 0.1, max: 3 },
    minChartSpan: 0.05,
    inputs: ["waist", "height"],
    calculate: (values) => at(values, 0) / at(values, 1),
  }),
  derivedMeasure({
    id: "waist-to-hip",
    nameKey: "modules.biometrics.measure.waist-to-hip",
    descriptionKey: "modules.biometrics.measure.waist-to-hip.description",
    category: MeasureCategory.Derived,
    dimension: Dimension.Ratio,
    canonicalUnit: "ratio",
    precision: { ratio: 0.01 },
    limits: { min: 0.1, max: 3 },
    minChartSpan: 0.05,
    inputs: ["waist", "hips"],
    calculate: (values) => at(values, 0) / at(values, 1),
  }),
];

const DERIVED_IDS = new Set<string>(DERIVED_MEASURES.map(({ id }) => id));

/** The derived measure with `id`, if it is one. */
export function derivedMeasureOf(id: string): AnyDerivedMeasure | undefined {
  return DERIVED_MEASURES.find((entry) => entry.id === id);
}

/**
 * Whether a measure can have readings recorded, in a recording or a check-in: every measure but a
 * derived one. A recordable measure has a current definition; a derived measure has none.
 */
export function isRecordable(measureId: string): boolean {
  return !DERIVED_IDS.has(measureId);
}

/**
 * How `listMeasures` tells recorded and derived measures apart: whether readings of it can be
 * recorded, and the measures it is calculated from (none for a recorded measure).
 */
export interface Derivation {
  recordable: boolean;
  inputs: MeasureId[];
}

/** A recorded measure's derivation: recordable, from nothing. */
export const RECORDED: Readonly<Derivation> = { recordable: true, inputs: [] };

/**
 * How `listMeasures` describes a derived measure: as a standard one, plus its inputs.
 * `hasReadings` says the user has a reading of every input, so the measure has a value. It has
 * no definition of its own: it is calculated, never recorded under one.
 */
export function describeDerivedMeasure(
  entry: AnyDerivedMeasure,
  hasReadings: boolean,
): Omit<MeasureDescription, "id" | "category" | "definition"> &
  Derivation & {
    id: DerivedMeasureId;
    category: typeof MeasureCategory.Derived;
    definition: null;
  } {
  const inCanonical = (value: number): Quantity => ({ value, unit: entry.canonicalUnit });
  return {
    id: entry.id,
    origin: MeasureOrigin.Standard,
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
  inputs: { measure: MeasureId; takenAt: Date }[];
}

/** Readings are ordered by collection time, then id, as "latest" is everywhere. */
const byTime = (a: InputReading, b: InputReading) =>
  a.takenAt.getTime() - b.takenAt.getTime() || a.id.localeCompare(b.id);

function valueOf(
  measure: AnyDerivedMeasure,
  latest: readonly (InputReading | undefined)[],
): DerivedValue | undefined {
  const used: { measure: MeasureId; reading: InputReading }[] = [];
  for (const [index, input] of measure.inputs.entries()) {
    const reading = latest[index];
    // Missing input information is never assumed: no value, rather than zero.
    if (!reading) return undefined;
    used.push({ measure: input, reading });
  }
  return {
    takenAt: new Date(Math.max(...used.map(({ reading }) => reading.takenAt.getTime()))),
    value: measure.calculate(used.map(({ reading }) => reading.value)),
    inputs: used.map(({ measure: input, reading }) => ({
      measure: input,
      takenAt: reading.takenAt,
    })),
  };
}

/**
 * `measure`'s value at `time`: each input's latest reading at or before it, however old. Without
 * `time`, each input's latest reading. Undefined while an input has no such reading.
 */
export function derivedValueAt(
  measure: AnyDerivedMeasure,
  readingsByInput: ReadonlyMap<string, readonly InputReading[]>,
  time?: Date,
): DerivedValue | undefined {
  return valueOf(measure, latestAt(measure, readingsByInput, time));
}

/** An input of a derived value: its latest reading's value and time, or null for both. */
export interface DerivedInput {
  measure: MeasureId;
  /** In the input's canonical unit. */
  value: { value: number; unit: ValueUnit } | null;
  takenAt: Date | null;
}

/**
 * Each of `measure`'s inputs, in order, with its latest reading at or before `time` (or its latest),
 * however old: what a derived value at that time is calculated from.
 */
export function derivedInputsAt(
  measure: AnyDerivedMeasure,
  readingsByInput: ReadonlyMap<string, readonly InputReading[]>,
  time?: Date,
): DerivedInput[] {
  const latest = latestAt(measure, readingsByInput, time);
  return measure.inputs.map((input, index) => {
    const reading = latest[index];
    return {
      measure: input,
      value: reading ? { value: reading.value, unit: inputUnit(input) } : null,
      takenAt: reading?.takenAt ?? null,
    };
  });
}

const latestAt = (
  measure: AnyDerivedMeasure,
  readingsByInput: ReadonlyMap<string, readonly InputReading[]>,
  time: Date | undefined,
) =>
  measure.inputs.map((input) =>
    (readingsByInput.get(input) ?? [])
      .filter(({ takenAt }) => time === undefined || takenAt.getTime() <= time.getTime())
      .toSorted(byTime)
      .at(-1),
  );

function inputUnit(input: MeasureId): ValueUnit {
  const entry = MEASURES.find(({ id }) => id === input);
  if (!entry) throw new Error(`A derived measurement's input ${input} is not in the catalogue`);
  return catalogueUnit(entry);
}

/**
 * `measure`'s values over time, oldest first: a point at each input reading's time, once every
 * input has a reading. Readings at one instant make one point.
 */
export function derivedSeries(
  measure: AnyDerivedMeasure,
  readingsByInput: ReadonlyMap<string, readonly InputReading[]>,
): DerivedValue[] {
  const events = measure.inputs
    .flatMap((input, index) =>
      (readingsByInput.get(input) ?? []).map((reading) => ({ index, reading })),
    )
    .toSorted((a, b) => byTime(a.reading, b.reading));
  const latest: (InputReading | undefined)[] = measure.inputs.map(() => undefined);
  const series: DerivedValue[] = [];
  events.forEach(({ index, reading }, position) => {
    latest[index] = reading;
    // Every reading at this instant counts before its point is made.
    if (events[position + 1]?.reading.takenAt.getTime() === reading.takenAt.getTime()) return;
    const point = valueOf(measure, latest);
    if (point) series.push(point);
  });
  return series;
}
