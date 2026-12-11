// Public entrypoint (@wellkin/biometrics/seed): dev-only builders for the dev seed, stories and
// tests, so fixtures match what the module really returns.
import type { Capabilities } from "@wellkin/client";
import {
  type BiometricsConfig,
  configuredMeasures,
  describeMeasure,
  MEASURES,
  type MeasureId,
} from "./src/catalogue.ts";

type MeasureList = Capabilities["modules.biometrics.listMeasures"]["output"];
type Reading = Capabilities["modules.biometrics.logReading"]["output"];
type ReadingPage = Capabilities["modules.biometrics.listReadings"]["output"];
type MetricPoints = Capabilities["modules.biometrics.metricValues"]["output"];

/** What `listMeasures` returns for a deployment with `config`. */
export function measureList(config: BiometricsConfig = {}): MeasureList {
  return { items: configuredMeasures(config).map(describeMeasure) };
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
