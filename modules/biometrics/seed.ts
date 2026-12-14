// Public entrypoint (@wellkin/biometrics/seed): dev-only builders for the dev seed, stories and
// tests, so fixtures match what the module really returns.
import type { Capabilities } from "@wellkin/client";
import {
  type BiometricsConfig,
  catalogueUnit,
  configuredMeasures,
  describeMeasure,
  isScale,
  MEASURES,
  type MeasureId,
  metricIdOf,
} from "./src/catalogue.ts";
import { PROVIDED_CHECK_INS, providedNameKey } from "./src/provided-check-ins.ts";
import { valueRuleOf } from "./src/server/rules.ts";
import {
  DERIVED_MEASURES,
  type DerivedMeasureId,
  derivedMeasureOf,
  derivedSeries,
  derivedValueAt,
  describeDerivedMeasure,
  RECORDED,
} from "./src/derived.ts";
import { describeCustomMeasure } from "./src/custom-measure.ts";
import { type CustomDimension, customQuantity } from "./src/custom-quantity.ts";

type MeasureList = Capabilities["modules.biometrics.listMeasures"]["output"];
type Reading = Capabilities["modules.biometrics.listReadings"]["output"]["items"][number];
type Recording = Capabilities["modules.biometrics.recordReadings"]["output"];
type ReadingPage = Capabilities["modules.biometrics.listReadings"]["output"];
type MetricPoints = Capabilities["modules.biometrics.metricValues"]["output"];
type CheckIn = Capabilities["modules.biometrics.listCheckIns"]["output"]["items"][number];
type DerivedValue = Capabilities["modules.biometrics.getDerivedValue"]["output"];
type TrackingGroup =
  Capabilities["modules.biometrics.listTrackingGroups"]["output"]["items"][number];

/**
 * What `listMeasures` returns for a deployment with `config`, to a user who has readings of
 * `withReadings` only.
 */
export function measureList(
  config: BiometricsConfig = {},
  withReadings: readonly string[] = [],
): MeasureList {
  return {
    items: [
      ...configuredMeasures(config).map((entry) => ({
        ...describeMeasure(entry, withReadings.includes(entry.id)),
        ...RECORDED,
      })),
      ...DERIVED_MEASURES.map((entry) =>
        describeDerivedMeasure(
          entry,
          entry.inputs.every((input) => withReadings.includes(input)),
        ),
      ),
    ],
  };
}

/**
 * A custom measure as `listMeasures` returns it: the user's own `name` measured in `dimension`,
 * at version 1 unless `overrides` say otherwise.
 */
export function customMeasureOf(
  name: string,
  dimension: CustomDimension,
  overrides: { id?: string; description?: string; version?: number; hasReadings?: boolean } = {},
): MeasureList["items"][number] {
  return describeCustomMeasure(
    {
      id: overrides.id ?? "019ca8bb-b5c0-7000-8000-00000000c057",
      name,
      description: overrides.description ?? "",
      version: overrides.version ?? 1,
      quantity: customQuantity(dimension),
    },
    overrides.hasReadings ?? false,
  );
}

/**
 * The metrics Biometrics declares for a deployment with `config`, for checking seeded goals: a
 * scale's with no dimension, its unit `scale:<min>-<max>` and its bounds as limits.
 */
export function seedMetrics(config: BiometricsConfig = {}) {
  return configuredMeasures(config).map((entry) => ({
    id: metricIdOf(entry.id),
    dimension: isScale(entry) ? null : entry.dimension,
    canonicalUnit: catalogueUnit(entry),
    limits: valueRuleOf(entry).limits,
  }));
}

let fixtureCount = 0;

/**
 * A reading as `listReadings` returns it, alone in its recording: `value` is in the measure's
 * canonical unit, and the id (shared by its recording) is a valid, distinct UUIDv7.
 */
export function readingOf(
  measure: MeasureId,
  value: number,
  takenAt: string,
  overrides: Partial<Omit<Reading, "measure" | "definition" | "value" | "takenAt">> = {},
): Reading {
  fixtureCount += 1;
  const entry = MEASURES.find(({ id }) => id === measure);
  const canonicalUnit = entry ? catalogueUnit(entry) : "";
  const id = `019ca8bb-b5c0-7000-8000-${fixtureCount.toString(16).padStart(12, "0")}`;
  return {
    id,
    measure,
    definition: fixtureDefinitionId(measure),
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

/** A check-in as `listCheckIns` returns it, named by the user, with a valid, distinct id. */
export function checkInOf(name: string, members: readonly MeasureId[]): CheckIn {
  fixtureCount += 1;
  const id = `019ca8bb-b5c0-7000-9000-${fixtureCount.toString(16).padStart(12, "0")}`;
  return { id, name, nameKey: null, members: [...members], version: 1 };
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
      members: [...members],
      version: 1,
    };
  });
}

const inputsOf = (measure: DerivedMeasureId, readings: readonly Reading[]) => {
  const entry = derivedMeasureOf(measure);
  if (!entry) throw new Error(`No derived measure ${measure}`);
  const byInput = new Map(
    entry.inputs.map((input) => [
      input,
      readings
        .filter((reading) => reading.measure === input)
        .map(({ id, takenAt, value }) => ({ id, takenAt: new Date(takenAt), value: value.value })),
    ]),
  );
  return { entry, byInput };
};

/** What `getDerivedValue` returns for `measure` from the user's input `readings`. */
export function derivedValueOf(measure: DerivedMeasureId, ...readings: Reading[]): DerivedValue {
  const { entry, byInput } = inputsOf(measure, readings);
  const value = derivedValueAt(entry, byInput);
  return {
    measure,
    value: value ? { value: value.value, unit: entry.canonicalUnit } : null,
    takenAt: value?.takenAt.toISOString() ?? null,
    inputs: entry.inputs.map((input) => ({
      measure: input,
      takenAt:
        readings
          .filter((reading) => reading.measure === input)
          .map(({ takenAt }) => takenAt)
          .toSorted()
          .at(-1) ?? null,
    })),
  };
}

/** What `metricValues` returns for `measure`'s metric from the user's input `readings`. */
export function derivedPointsOf(measure: DerivedMeasureId, ...readings: Reading[]): MetricPoints {
  const { entry, byInput } = inputsOf(measure, readings);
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
import { fixtureDefinitionId } from "./src/seed/write-readings.ts";
export {
  fixtureDefinitionId,
  seedReadingOutputs,
  writeSeedReadings,
} from "./src/seed/write-readings.ts";
