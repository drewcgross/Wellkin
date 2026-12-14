import type { Transaction } from "@wellkin/core/server";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { type BiometricsConfig, configuredMeasures } from "../catalogue.ts";
import { readingFrom, type ReadingOutput } from "../server/reading.ts";
import { measureDefinition, reading, recording, ValueType } from "../server/schema.ts";
import { type SeedReading, type SeedVersions, versionsOf } from "./seed-reading.ts";

// Postgres caps a statement at 65,535 parameters; a reading row takes 12.
const INSERT_BATCH = 1_000;

function versionedReadings(readings: readonly SeedReading[], now: Date, config: BiometricsConfig) {
  const byId = new Map(configuredMeasures(config).map((entry) => [entry.id, entry]));
  return readings.map((seeded) => {
    const entry = byId.get(seeded.measure);
    if (!entry) throw new Error(`Seed reading ${seeded.id} has unknown measure`);
    return { seeded, entry, versions: versionsOf(seeded, entry, now) };
  });
}

type Version<K extends keyof SeedVersions> = SeedVersions[K][number];

function recordingRowOf(userId: string, seeded: SeedReading, version: Version<"recording">) {
  const { fields, ...rest } = version;
  return { id: seeded.id, userId, ...fields, ...rest, createdAt: seeded.loggedAt };
}

function readingRowOf(
  userId: string,
  seeded: SeedReading,
  definitionId: string,
  version: Version<"reading">,
) {
  const { fields, ...rest } = version;
  return {
    id: seeded.id,
    userId,
    recordingId: seeded.id,
    measureId: seeded.measure,
    definitionId,
    ...fields,
    ...rest,
    createdAt: seeded.loggedAt,
  };
}

/**
 * Writes `readings` for `userId` straight to the module's tables, as the dev seed's transaction
 * (which carries the seed principal for history): each is inserted as recorded, under its
 * measure's current definition, then every correction and deletion is applied as its own update,
 * so history holds one entry per change. Throws, so the seed rolls back, if any version breaks a
 * rule or is changed after `now`.
 */
export async function writeSeedReadings(
  tx: Transaction,
  userId: string,
  readings: readonly SeedReading[],
  now: Date,
  config: BiometricsConfig = {},
): Promise<void> {
  const stories = versionedReadings(readings, now, config);
  if (stories.length === 0) return;
  const definitions = await tx
    .select({ id: measureDefinition.id, measureId: measureDefinition.measureId })
    .from(measureDefinition)
    .where(
      and(
        inArray(measureDefinition.measureId, [...new Set(readings.map(({ measure }) => measure))]),
        eq(measureDefinition.current, true),
        isNull(measureDefinition.deletedAt),
      ),
    );
  const definitionOf = (seeded: SeedReading) => {
    const found = definitions.find(({ measureId }) => measureId === seeded.measure);
    if (!found) throw new Error(`Measure ${seeded.measure} has no current definition`);
    return found.id;
  };

  for (let start = 0; start < stories.length; start += INSERT_BATCH) {
    const batch = stories.slice(start, start + INSERT_BATCH);
    await tx
      .insert(recording)
      .values(
        batch.map(({ seeded, versions }) => recordingRowOf(userId, seeded, versions.recording[0]!)),
      );
    await tx
      .insert(reading)
      .values(
        batch.map(({ seeded, versions }) =>
          readingRowOf(userId, seeded, definitionOf(seeded), versions.reading[0]!),
        ),
      );
  }
  // One update per change, in order: history must record each version, and a seed corrects only
  // a handful of readings.
  for (const { seeded, versions } of stories) {
    for (const version of versions.recording.slice(1)) {
      await tx
        .update(recording)
        .set(recordingRowOf(userId, seeded, version))
        .where(and(eq(recording.id, seeded.id), eq(recording.version, version.version - 1)));
    }
    for (const version of versions.reading.slice(1)) {
      await tx
        .update(reading)
        .set(readingRowOf(userId, seeded, definitionOf(seeded), version))
        .where(and(eq(reading.id, seeded.id), eq(reading.version, version.version - 1)));
    }
  }
}

/**
 * A stand-in id for a standard measure's definition, for fixtures with no database: a real
 * definition's id is made when the deployment migrates.
 */
export function fixtureDefinitionId(measure: string): string {
  let hex = 7;
  for (let index = 0; index < measure.length; index += 1) {
    hex = (hex * 31 + measure.charCodeAt(index)) % 2 ** 48;
  }
  return `00000000-0000-7000-8000-${hex.toString(16).padStart(12, "0")}`;
}

/**
 * `readings` as `listReadings` returns them, newest first: their latest versions, deleted ones
 * left out. For MSW fixtures, so stories show what the seeded personas do.
 */
export function seedReadingOutputs(
  readings: readonly SeedReading[],
  now: Date,
  config: BiometricsConfig = {},
): ReadingOutput[] {
  return versionedReadings(readings, now, config)
    .flatMap(({ seeded, entry, versions }) => {
      const latest = versions.reading.at(-1);
      const of = versions.recording.at(-1);
      if (!latest || !of || latest.deletedAt !== null) return [];
      const definitionId = fixtureDefinitionId(seeded.measure);
      return [
        readingFrom({
          reading: readingRowOf("", seeded, definitionId, latest),
          recording: { id: seeded.id, version: of.version, ...of.fields },
          definition: {
            id: definitionId,
            measureId: seeded.measure,
            valueType: ValueType.Quantity,
            canonicalUnit: entry.canonicalUnit,
            scaleMin: null,
            scaleMax: null,
            lowLabel: null,
            highLabel: null,
            current: true,
            version: 1,
            createdAt: seeded.loggedAt,
            updatedAt: seeded.loggedAt,
            deletedAt: null,
          },
        }),
      ];
    })
    .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt) || b.id.localeCompare(a.id));
}
