import { type BiometricsConfig, configuredMeasurements } from "../catalogue.ts";
import { catalogueDefinition } from "../server/definitions.ts";
import { readingFrom, type ReadingOutput } from "../server/reading.ts";
import { type SeedReading, type SeedVersions, versionsOf } from "./seed-reading.ts";

// Seeded readings as rows and as `listReadings` returns them. Browser-safe: MSW fixtures and
// stories use the outputs; the database writer (`write-readings.ts`) uses the rows.

export function versionedReadings(
  readings: readonly SeedReading[],
  now: Date,
  config: BiometricsConfig,
) {
  const byId = new Map(configuredMeasurements(config).map((entry) => [entry.id, entry]));
  return readings.map((seeded) => {
    const entry = byId.get(seeded.measurement);
    if (!entry) throw new Error(`Seed reading ${seeded.id} has unknown measurement`);
    return { seeded, entry, versions: versionsOf(seeded, entry, now) };
  });
}

type Version<K extends keyof SeedVersions> = SeedVersions[K][number];

export function recordingRowOf(userId: string, seeded: SeedReading, version: Version<"recording">) {
  const { fields, ...rest } = version;
  return { id: seeded.id, userId, ...fields, ...rest, createdAt: seeded.loggedAt };
}

export function readingRowOf(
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
    measurementId: seeded.measurement,
    definitionId,
    ...fields,
    ...rest,
    createdAt: seeded.loggedAt,
  };
}

/**
 * A stand-in id for a standard measurement's definition, for fixtures with no database: a real
 * definition's id is made when the deployment migrates.
 */
export function fixtureDefinitionId(measurement: string): string {
  let hex = 7;
  for (let index = 0; index < measurement.length; index += 1) {
    hex = (hex * 31 + measurement.charCodeAt(index)) % 2 ** 48;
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
      const definitionId = fixtureDefinitionId(seeded.measurement);
      return [
        readingFrom({
          reading: readingRowOf("", seeded, definitionId, latest),
          recording: { id: seeded.id, version: of.version, ...of.fields },
          definition: {
            id: definitionId,
            measurementId: seeded.measurement,
            ...catalogueDefinition(entry),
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
