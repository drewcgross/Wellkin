import type { Transaction } from "@wellkin/core/server";
import { and, eq, inArray, isNull } from "drizzle-orm";
import type { BiometricsConfig } from "../catalogue.ts";
import { measurementDefinition, reading, recording } from "../server/schema.ts";
import { readingRowOf, recordingRowOf, versionedReadings } from "./reading-outputs.ts";
import type { SeedReading } from "./seed-reading.ts";

// Postgres caps a statement at 65,535 parameters; a reading row takes 12.
const INSERT_BATCH = 1_000;

/**
 * Writes `readings` for `userId` straight to the module's tables, as the dev seed's transaction
 * (which carries the seed principal for history): each is inserted as recorded, under its
 * measurement's current definition, then every correction and deletion is applied as its own update,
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
    .select({ id: measurementDefinition.id, measurementId: measurementDefinition.measurementId })
    .from(measurementDefinition)
    .where(
      and(
        inArray(measurementDefinition.measurementId, [
          ...new Set(readings.map(({ measurement }) => measurement)),
        ]),
        eq(measurementDefinition.current, true),
        isNull(measurementDefinition.deletedAt),
      ),
    );
  const definitionOf = (seeded: SeedReading) => {
    const found = definitions.find(({ measurementId }) => measurementId === seeded.measurement);
    if (!found) throw new Error(`Measurement ${seeded.measurement} has no current definition`);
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
