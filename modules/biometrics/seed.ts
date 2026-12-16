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
import { type CustomAssessment, describeCustomMeasure } from "./src/custom-measure.ts";
import { normalizeScale } from "./src/custom-scale.ts";
import { type CustomDimension, customQuantity } from "./src/custom-quantity.ts";
import {
  PROVIDED_CHECK_INS,
  providedDescriptionKey,
  providedNameKey,
} from "./src/provided-check-ins.ts";
import { valueRuleOf } from "./src/server/rules.ts";
import {
  DERIVED_MEASURES,
  type DerivedMeasureId,
  derivedMeasureOf,
  derivedSeries,
  derivedInputsAt,
  derivedValueAt,
  describeDerivedMeasure,
  RECORDED,
} from "./src/derived.ts";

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
        ...describeMeasure(
          entry,
          { hasReadings: withReadings.includes(entry.id), hasEarlierReadings: false },
          fixtureDefinitionId(entry.id),
        ),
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
  overrides: CustomOverrides = {},
): MeasureList["items"][number] {
  return customOf(name, { quantity: customQuantity(dimension), scale: null }, overrides);
}

/**
 * A custom scale as `listMeasures` returns it: the user's own `name` rated from `scale.min` to
 * `scale.max`, at version 1 unless `overrides` say otherwise.
 */
export function customScaleOf(
  name: string,
  scale: { min: number; max: number; lowLabel?: string | null; highLabel?: string | null },
  overrides: CustomOverrides = {},
): MeasureList["items"][number] {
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
  return describeCustomMeasure(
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

/**
 * A reading of `measure` (any, custom ones included) as `listReadings` returns it, alone in its
 * recording: under its current definition, or under `earlier`, a definition since replaced, with
 * that definition's unit.
 */
export function readingUnder(
  measure: { id: string; definition: string | null; canonicalUnit: string },
  value: number,
  takenAt: string,
  earlier?: { definition: string; unit: string },
): Reading {
  const definition = earlier?.definition ?? measure.definition;
  if (definition === null) throw new Error(`${measure.id} is derived: it has no readings`);
  fixtureCount += 1;
  const id = `019ca8bb-b5c0-7000-8000-${fixtureCount.toString(16).padStart(12, "0")}`;
  return {
    id,
    measure: measure.id,
    definition,
    recording: { id, version: 1 },
    value: { value, unit: earlier?.unit ?? measure.canonicalUnit },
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
  members: readonly MeasureId[],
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
    inputs: derivedInputsAt(entry, byInput).map((input) => ({
      ...input,
      takenAt: input.takenAt?.toISOString() ?? null,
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
// Seed writers for what a user makes, e.g. to arrange a user at a limit before its last create.
export type { SeedMeasure } from "./src/seed/write-measures.ts";
export { writeSeedMeasures } from "./src/seed/write-measures.ts";
export type { SeedSet } from "./src/seed/write-sets.ts";
export { writeSeedCheckIns, writeSeedTrackingGroups } from "./src/seed/write-sets.ts";
