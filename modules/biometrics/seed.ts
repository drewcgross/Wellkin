// Public entrypoint (@wellkin/biometrics/seed): dev-only builders for the dev seed, stories and
// tests, so fixtures match what the module really returns.
import type { Capabilities } from "@wellkin/client";
import {
  type BiometricsConfig,
  configuredMeasures,
  describeMeasure,
  MEASURES,
  type MeasureId,
  metricIdOf,
} from "./src/catalogue.ts";

type MeasureList = Capabilities["modules.biometrics.listMeasures"]["output"];
type Reading = Capabilities["modules.biometrics.logReading"]["output"];
type ReadingPage = Capabilities["modules.biometrics.listReadings"]["output"];
type MetricPoints = Capabilities["modules.biometrics.metricValues"]["output"];

/** What `listMeasures` returns for a deployment with `config`. */
export function measureList(config: BiometricsConfig = {}): MeasureList {
  return { items: configuredMeasures(config).map(describeMeasure) };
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
 * A reading as `logReading`/`listReadings` return it: `value` is in the measure's canonical unit,
 * and the id is a valid, distinct UUIDv7.
 */
export function readingOf(
  measure: MeasureId,
  value: number,
  takenAt: string,
  overrides: Partial<Omit<Reading, "measure" | "value" | "takenAt">> = {},
): Reading {
  fixtureCount += 1;
  const canonicalUnit = MEASURES.find(({ id }) => id === measure)?.canonicalUnit ?? "";
  return {
    id: `019ca8bb-b5c0-7000-8000-${fixtureCount.toString(16).padStart(12, "0")}`,
    measure,
    value: { value, unit: canonicalUnit },
    takenAt,
    note: null,
    version: 1,
    createdAt: takenAt,
    updatedAt: takenAt,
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
export { seedReadingOutputs, writeSeedReadings } from "./src/seed/write-readings.ts";
