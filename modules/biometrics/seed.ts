// Public entrypoint (@wellkin/biometrics/seed): dev-only builders for the dev seed, stories and
// tests, so fixtures match what the module really returns. Browser-safe: what writes to the
// database is in @wellkin/biometrics/seed/server.
import type { Capabilities } from "@wellkin/client";
import {
  type BiometricsConfig,
  catalogueUnit,
  configuredMeasurements,
  describeMeasurement,
  isScale,
  MEASUREMENTS,
  type MeasurementId,
  metricIdOf,
} from "./src/catalogue.ts";
import { type CustomAssessment, describeCustomMeasurement } from "./src/custom-measurement.ts";
import { normalizeScale } from "./src/custom-scale.ts";
import { type CustomDimension, customQuantity } from "./src/custom-quantity.ts";
import {
  PROVIDED_CHECK_INS,
  providedDescriptionKey,
  providedNameKey,
} from "./src/provided-check-ins.ts";
import { valueRuleOf } from "./src/server/rules.ts";
import {
  DERIVED_MEASUREMENTS,
  type DerivedMeasurementId,
  derivedMeasurementOf,
  derivedSeries,
  derivedInputsAt,
  derivedValueAt,
  describeDerivedMeasurement,
  RECORDED,
} from "./src/derived.ts";

type MeasurementList = Capabilities["modules.biometrics.listMeasurements"]["output"];
type Reading = Capabilities["modules.biometrics.listReadings"]["output"]["items"][number];
type Recording = Capabilities["modules.biometrics.recordReadings"]["output"];
type ReadingPage = Capabilities["modules.biometrics.listReadings"]["output"];
type MetricPoints = Capabilities["modules.biometrics.metricValues"]["output"];
type CheckIn = Capabilities["modules.biometrics.listCheckIns"]["output"]["items"][number];
type DerivedValue = Capabilities["modules.biometrics.getDerivedValue"]["output"];
type TrackingGroup =
  Capabilities["modules.biometrics.listTrackingGroups"]["output"]["items"][number];

/**
 * What `listMeasurements` returns for a deployment with `config`, to a user who has readings of
 * `withReadings` only.
 */
export function measurementList(
  config: BiometricsConfig = {},
  withReadings: readonly string[] = [],
): MeasurementList {
  return {
    items: [
      ...configuredMeasurements(config).map((entry) => ({
        ...describeMeasurement(
          entry,
          { hasReadings: withReadings.includes(entry.id), hasEarlierReadings: false },
          fixtureDefinitionId(entry.id),
        ),
        ...RECORDED,
      })),
      ...DERIVED_MEASUREMENTS.map((entry) =>
        describeDerivedMeasurement(
          entry,
          entry.inputs.every((input) => withReadings.includes(input)),
        ),
      ),
    ],
  };
}

/**
 * A custom measurement as `listMeasurements` returns it: the user's own `name` measured in `dimension`,
 * at version 1 unless `overrides` say otherwise.
 */
export function customMeasurementOf(
  name: string,
  dimension: CustomDimension,
  overrides: CustomOverrides = {},
): MeasurementList["items"][number] {
  return customOf(name, { quantity: customQuantity(dimension), scale: null }, overrides);
}

/**
 * A custom scale as `listMeasurements` returns it: the user's own `name` rated from `scale.min` to
 * `scale.max`, at version 1 unless `overrides` say otherwise.
 */
export function customScaleOf(
  name: string,
  scale: { min: number; max: number; lowLabel?: string | null; highLabel?: string | null },
  overrides: CustomOverrides = {},
): MeasurementList["items"][number] {
  return customOf(name, { quantity: null, scale: normalizeScale(scale) }, overrides);
}

interface CustomOverrides {
  id?: string;
  description?: string;
  version?: number;
  hasReadings?: boolean;
  hasEarlierReadings?: boolean;
  definition?: string;
}

const CUSTOM_FIXTURE_ID = "019ca8bb-b5c0-7000-8000-00000000c057";

function customOf(name: string, assessment: CustomAssessment, overrides: CustomOverrides) {
  const id = overrides.id ?? CUSTOM_FIXTURE_ID;
  return describeCustomMeasurement(
    {
      id,
      name,
      description: overrides.description ?? "",
      version: overrides.version ?? 1,
      definition: overrides.definition ?? fixtureDefinitionId(id),
      ...assessment,
    },
    {
      hasReadings: overrides.hasReadings ?? false,
      hasEarlierReadings: overrides.hasEarlierReadings ?? false,
    },
  );
}

/**
 * The metrics Biometrics declares for a deployment with `config`, for checking seeded goals: a
 * scale's with no dimension, its unit `scale:<min>-<max>` and its bounds as limits.
 */
export function seedMetrics(config: BiometricsConfig = {}) {
  return configuredMeasurements(config).map((entry) => ({
    id: metricIdOf(entry.id),
    dimension: isScale(entry) ? null : entry.dimension,
    canonicalUnit: catalogueUnit(entry),
    limits: valueRuleOf(entry).limits,
  }));
}

let fixtureCount = 0;

/**
 * A reading as `listReadings` returns it, alone in its recording: `value` is in the measurement's
 * canonical unit, and the id (shared by its recording) is a valid, distinct UUIDv7.
 */
export function readingOf(
  measurement: MeasurementId,
  value: number,
  takenAt: string,
  overrides: Partial<Omit<Reading, "measurement" | "definition" | "value" | "takenAt">> = {},
): Reading {
  fixtureCount += 1;
  const entry = MEASUREMENTS.find(({ id }) => id === measurement);
  const canonicalUnit = entry ? catalogueUnit(entry) : "";
  const id = `019ca8bb-b5c0-7000-8000-${fixtureCount.toString(16).padStart(12, "0")}`;
  return {
    id,
    measurement,
    definition: fixtureDefinitionId(measurement),
    recording: { id: overrides.id ?? id, version: 1 },
    value: { value, unit: canonicalUnit },
    takenAt,
    note: null,
    version: 1,
    createdAt: takenAt,
    updatedAt: takenAt,
    ...overrides,
  };
}

/**
 * A reading of `measurement` (any, custom ones included) as `listReadings` returns it, alone in its
 * recording: under its current definition, or under `earlier`, a definition since replaced, with
 * that definition's unit.
 */
export function readingUnder(
  measurement: { id: string; definition: string | null; canonicalUnit: string },
  value: number,
  takenAt: string,
  earlier?: { definition: string; unit: string },
): Reading {
  const definition = earlier?.definition ?? measurement.definition;
  if (definition === null) throw new Error(`${measurement.id} is derived: it has no readings`);
  fixtureCount += 1;
  const id = `019ca8bb-b5c0-7000-8000-${fixtureCount.toString(16).padStart(12, "0")}`;
  return {
    id,
    measurement: measurement.id,
    definition,
    recording: { id, version: 1 },
    value: { value, unit: earlier?.unit ?? measurement.canonicalUnit },
    takenAt,
    note: null,
    version: 1,
    createdAt: takenAt,
    updatedAt: takenAt,
  };
}

/** What `recordReadings` returns for a recording holding `readings`, with their time and note. */
export function recordingOf(
  readings: readonly Reading[],
  overrides: Partial<Recording> = {},
): Recording {
  const [first] = readings;
  if (!first) throw new Error("A recording holds at least one reading");
  return {
    id: first.recording.id,
    takenAt: first.takenAt,
    note: first.note,
    version: first.recording.version,
    createdAt: first.createdAt,
    updatedAt: first.updatedAt,
    readings: [...readings],
    ...overrides,
  };
}

/** A tracking group as `listTrackingGroups` returns it, with a valid, distinct UUIDv7 id. */
export function trackingGroupOf(
  name: string,
  members: readonly string[],
  overrides: Partial<Omit<TrackingGroup, "name" | "members">> = {},
): TrackingGroup {
  fixtureCount += 1;
  return {
    id: `019ca8bb-b5c0-7000-9000-${fixtureCount.toString(16).padStart(12, "0")}`,
    name,
    description: null,
    members: [...members],
    version: 1,
    ...overrides,
  };
}

/** A last `listReadings` page holding `items`, newest first. */
export function readingPage(...items: Reading[]): ReadingPage {
  return { items, nextCursor: null };
}

/** What `metricValues` returns for `readings`: their points, oldest first. */
export function metricPointsOf(...readings: Reading[]): MetricPoints {
  return readings
    .map(({ takenAt, value }) => ({ takenAt, value }))
    .toSorted((a, b) => a.takenAt.localeCompare(b.takenAt));
}

/**
 * A check-in as `listCheckIns` returns it, named by the user, with a valid, distinct id; it has
 * the user's `description`, or none.
 */
export function checkInOf(
  name: string,
  members: readonly MeasurementId[],
  description: string | null = null,
): CheckIn {
  fixtureCount += 1;
  const id = `019ca8bb-b5c0-7000-9000-${fixtureCount.toString(16).padStart(12, "0")}`;
  return {
    id,
    name,
    nameKey: null,
    description,
    descriptionKey: null,
    members: [...members],
    version: 1,
  };
}

/** What `listCheckIns` returns to a user who has not changed their check-ins. */
export function providedCheckIns(): CheckIn[] {
  return PROVIDED_CHECK_INS.map(({ provided, members }) => {
    fixtureCount += 1;
    const id = `019ca8bb-b5c0-7000-a000-${fixtureCount.toString(16).padStart(12, "0")}`;
    return {
      id,
      name: null,
      nameKey: providedNameKey(provided),
      description: null,
      descriptionKey: providedDescriptionKey(provided),
      members: [...members],
      version: 1,
    };
  });
}

const inputsOf = (measurement: DerivedMeasurementId, readings: readonly Reading[]) => {
  const entry = derivedMeasurementOf(measurement);
  if (!entry) throw new Error(`No derived measurement ${measurement}`);
  const byInput = new Map(
    entry.inputs.map((input) => [
      input,
      readings
        .filter((reading) => reading.measurement === input)
        .map(({ id, takenAt, value }) => ({ id, takenAt: new Date(takenAt), value: value.value })),
    ]),
  );
  return { entry, byInput };
};

/** What `getDerivedValue` returns for `measurement` from the user's input `readings`. */
export function derivedValueOf(
  measurement: DerivedMeasurementId,
  ...readings: Reading[]
): DerivedValue {
  const { entry, byInput } = inputsOf(measurement, readings);
  const value = derivedValueAt(entry, byInput);
  return {
    measurement,
    value: value ? { value: value.value, unit: entry.canonicalUnit } : null,
    takenAt: value?.takenAt.toISOString() ?? null,
    inputs: derivedInputsAt(entry, byInput).map((input) => ({
      ...input,
      takenAt: input.takenAt?.toISOString() ?? null,
    })),
  };
}

/** What `metricValues` returns for `measurement`'s metric from the user's input `readings`. */
export function derivedPointsOf(
  measurement: DerivedMeasurementId,
  ...readings: Reading[]
): MetricPoints {
  const { entry, byInput } = inputsOf(measurement, readings);
  return derivedSeries(entry, byInput).map(({ takenAt, value }) => ({
    takenAt: takenAt.toISOString(),
    value: { value, unit: entry.canonicalUnit },
  }));
}

// Seed builders (spec #21 "Seed"): each persona's readings as a story told from a fixed PRNG seed
// relative to an anchor, written by the dev seed and reused by MSW fixtures.
export type { SeedEdit, SeedReading } from "./src/seed/seed-reading.ts";
export type { ReadingStory, StoryContext } from "./src/seed/story.ts";
export { edgeReadings, imperialReadings, sparseReadings } from "./src/seed/stories.ts";
export { longHistoryReadings } from "./src/seed/long-history.ts";
import { fixtureDefinitionId } from "./src/seed/reading-outputs.ts";
export { fixtureDefinitionId, seedReadingOutputs } from "./src/seed/reading-outputs.ts";
