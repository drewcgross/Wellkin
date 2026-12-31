import { Dimension, type DisplaySpec } from "@wellkin/core";
import { DistanceScale } from "./exercise-terms.ts";

// The performance fields, code-defined because each fixes what its values mean: adding one is a
// code change, never an administrator's. Values are stored in the canonical unit and converted
// only to show or enter them. Names are domain knowledge, kept here by stable id, never content
// entries. Synced to `mod_training.performance_field` on every migrate.

/** What a field's values are: a number in a unit, a whole number on a bounded scale, or text. */
export const FieldValueType = { Quantity: "quantity", Scale: "scale", Text: "text" } as const;
export type FieldValueType = (typeof FieldValueType)[keyof typeof FieldValueType];

/** A plausible range in the canonical unit, inclusive; checked only when a value is written. */
export interface Limits {
  min: number;
  max: number;
}

interface FieldBase {
  /** Stable, kebab-case; stored on exercises and never changed. */
  id: string;
  name: string;
  /** Kept for exercises that name it, but never offered for new ones. Never removed. */
  retired: boolean;
}

export type PerformanceField = FieldBase &
  (
    | {
        valueType: typeof FieldValueType.Quantity | typeof FieldValueType.Scale;
        /** What values are stored in. Never changes: a different unit means a new field id. */
        canonicalUnit: string;
        /** Whole numbers only, such as repetitions. */
        whole: boolean;
        limits: Limits;
        /**
         * How values are shown and entered, with each unit's step. A distance has one per
         * distance scale, chosen by the exercise.
         */
        display: DisplaySpec | Readonly<Record<DistanceScale, DisplaySpec>>;
      }
    | { valueType: typeof FieldValueType.Text; maxLength: number }
  );

const SECOND_MS = 1000;
export const HOUR_MS = 3_600_000;

const mass = (id: string, name: string, max: number): PerformanceField => ({
  id,
  name,
  retired: false,
  valueType: FieldValueType.Quantity,
  canonicalUnit: "kg",
  whole: false,
  limits: { min: 0, max },
  display: { dimension: Dimension.Mass, precision: { kg: 0.25, lb: 0.5 } },
});

const time = (id: string, name: string, maxHours: number): PerformanceField => ({
  id,
  name,
  retired: false,
  valueType: FieldValueType.Quantity,
  canonicalUnit: "ms",
  whole: false,
  limits: { min: 0, max: maxHours * HOUR_MS },
  // Shown as a clock (m:ss, h:mm:ss) to the second, whatever the unit system.
  display: { dimension: Dimension.Time, precision: { ms: SECOND_MS } },
});

/** How a distance is shown and entered, by the exercise's distance scale. */
export const DISTANCE_DISPLAY = {
  [DistanceScale.Short]: {
    dimension: Dimension.Length,
    precision: { m: 1, yd: 1 },
    displayUnits: { metric: "m", imperial: "yd" },
  },
  [DistanceScale.Long]: {
    dimension: Dimension.Length,
    precision: { km: 0.01, mi: 0.01 },
    displayUnits: { metric: "km", imperial: "mi" },
  },
} as const satisfies Readonly<Record<DistanceScale, DisplaySpec>>;

/**
 * Every performance field, in catalogue order: the order an exercise's fields are always shown
 * in. Load and Assistance are as labelled on the implement, never summed with bodyweight; Setting
 * is the rare fallback for an unlabelled band or machine setting, never converted or compared.
 * Reps in reserve is an estimate whose top value reads "10+".
 */
export const PERFORMANCE_FIELDS = [
  {
    id: "repetitions",
    name: "Repetitions",
    retired: false,
    valueType: FieldValueType.Quantity,
    canonicalUnit: "count",
    whole: true,
    limits: { min: 0, max: 10_000 },
    display: { dimension: Dimension.Count, precision: { count: 1 } },
  },
  mass("load", "Load", 1000),
  mass("assistance", "Assistance", 500),
  { id: "setting", name: "Setting", retired: false, valueType: FieldValueType.Text, maxLength: 50 },
  time("hold", "Hold", 6),
  time("duration", "Duration", 24),
  {
    id: "distance",
    name: "Distance",
    retired: false,
    valueType: FieldValueType.Quantity,
    canonicalUnit: "m",
    whole: false,
    limits: { min: 0, max: 1_000_000 },
    display: DISTANCE_DISPLAY,
  },
  {
    id: "reps-in-reserve",
    name: "Reps in reserve",
    retired: false,
    valueType: FieldValueType.Scale,
    canonicalUnit: "scale:0-10",
    whole: true,
    limits: { min: 0, max: 10 },
    display: { dimension: null, canonicalUnit: "scale:0-10" },
  },
] as const satisfies readonly PerformanceField[];

export type PerformanceFieldId = (typeof PERFORMANCE_FIELDS)[number]["id"];

/** The field that needs its exercise to choose a distance scale. */
export const DISTANCE_FIELD = "distance" satisfies PerformanceFieldId;

/** The field whose values the exercise's load basis says what they count. */
export const LOAD_FIELD = "load" satisfies PerformanceFieldId;

const BY_ID: ReadonlyMap<string, PerformanceField> = new Map(
  PERFORMANCE_FIELDS.map((field) => [field.id, field]),
);

/** The performance field `id`, or none when the catalogue has no such field. */
export const performanceFieldOf = (id: string): PerformanceField | undefined => BY_ID.get(id);

/** The canonical unit a field's values are stored in; none for text. */
export const canonicalUnitOf = (field: PerformanceField): string | null =>
  field.valueType === FieldValueType.Text ? null : field.canonicalUnit;

/** `ids` in catalogue order, the order an exercise's fields are always shown in. */
export const inCatalogueOrder = (ids: readonly string[]): string[] =>
  PERFORMANCE_FIELDS.map(({ id }): string => id).filter((id) => ids.includes(id));
