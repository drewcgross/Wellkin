import type { Transaction } from "@wellkin/core/server";
import { and, eq } from "drizzle-orm";
import { type BiometricsConfig, configuredMeasures } from "../catalogue.ts";
import { readingFrom, type ReadingOutput } from "../server/reading.ts";
import { reading } from "../server/schema.ts";
import { type SeedReading, type SeedVersion, versionsOf } from "./seed-reading.ts";

// Postgres caps a statement at 65,535 parameters; a reading row takes 12.
const INSERT_BATCH = 1_000;

function versionedReadings(readings: readonly SeedReading[], now: Date, config: BiometricsConfig) {
  const byId = new Map(configuredMeasures(config).map((definition) => [definition.id, definition]));
  return readings.map((seeded) => {
    const definition = byId.get(seeded.measure);
    if (!definition) throw new Error(`Seed reading ${seeded.id} has unknown measure`);
    return { seeded, definition, versions: versionsOf(seeded, definition, now) };
  });
}

function rowOf(userId: string, seeded: SeedReading, version: SeedVersion) {
  return {
    id: seeded.id,
    userId,
    measureId: seeded.measure,
    ...version,
    createdAt: seeded.loggedAt,
  };
}

/**
 * Writes `readings` for `userId` straight to the module's table, as the dev seed's transaction
 * (which carries the seed principal for history): each is inserted as logged, then every edit
 * and deletion is applied as its own update, so history holds one entry per change. Throws, so
 * the seed rolls back, if any version breaks a rule or is changed after `now`.
 */
export async function writeSeedReadings(
  tx: Transaction,
  userId: string,
  readings: readonly SeedReading[],
  now: Date,
  config: BiometricsConfig = {},
): Promise<void> {
  const stories = versionedReadings(readings, now, config);
  const firstRows = stories.map(({ seeded, versions }) => rowOf(userId, seeded, versions[0]!));
  for (let start = 0; start < firstRows.length; start += INSERT_BATCH) {
    await tx.insert(reading).values(firstRows.slice(start, start + INSERT_BATCH));
  }
  // One update per change, in order: history must record each version, and a seed revises only
  // a handful of readings.
  for (const { seeded, versions } of stories) {
    for (const version of versions.slice(1)) {
      await tx
        .update(reading)
        .set(rowOf(userId, seeded, version))
        .where(and(eq(reading.id, seeded.id), eq(reading.version, version.version - 1)));
    }
  }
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
    .flatMap(({ seeded, definition, versions }) => {
      const latest = versions.at(-1);
      return latest && latest.deletedAt === null
        ? [readingFrom(rowOf("", seeded, latest), definition.canonicalUnit)]
        : [];
    })
    .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt) || b.id.localeCompare(a.id));
}
