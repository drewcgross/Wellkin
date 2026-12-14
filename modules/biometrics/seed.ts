// Public entrypoint (@wellkin/biometrics/seed): dev-only builders for the dev seed, stories and
// tests, so fixtures match what the module really returns.
import type { Capabilities } from "@wellkin/client";
import type { Dimension } from "@wellkin/core";
import {
  type BiometricsConfig,
  configuredMeasures,
  describeMeasure,
  MEASURES,
  type MeasureId,
  metricIdOf,
} from "./src/catalogue.ts";
import { describeCustomMeasure } from "./src/custom-measure.ts";
import { customQuantity } from "./src/custom-quantity.ts";

type MeasureList = Capabilities["modules.biometrics.listMeasures"]["output"];
type Reading = Capabilities["modules.biometrics.listReadings"]["output"]["items"][number];
type Recording = Capabilities["modules.biometrics.recordReadings"]["output"];
type ReadingPage = Capabilities["modules.biometrics.listReadings"]["output"];
type MetricPoints = Capabilities["modules.biometrics.metricValues"]["output"];

/**
 * What `listMeasures` returns for a deployment with `config`, to a user who has readings of
 * `withReadings` only.
 */
export function measureList(
  config: BiometricsConfig = {},
  withReadings: readonly string[] = [],
): MeasureList {
  return {
    items: configuredMeasures(config).map((entry) =>
      describeMeasure(entry, withReadings.includes(entry.id)),
    ),
  };
}

/**
 * A custom measure as `listMeasures` returns it: the user's own `name` measured in `dimension`,
 * at version 1 unless `overrides` say otherwise.
 */
export function customMeasureOf(
  name: string,
  dimension: Dimension,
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

/** The metrics Biometrics declares for a deployment with `config`, for checking seeded goals. */
export function seedMetrics(config: BiometricsConfig = {}) {
  return configuredMeasures(config).map(({ id, dimension, canonicalUnit, limits }) => ({
    id: metricIdOf(id),
    dimension,
    canonicalUnit,
    limits,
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
  const canonicalUnit = MEASURES.find(({ id }) => id === measure)?.canonicalUnit ?? "";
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
