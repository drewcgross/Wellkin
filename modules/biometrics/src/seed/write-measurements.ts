import type { IdGenerator, Transaction } from "@wellkin/core/server";
import { count, eq } from "drizzle-orm";
import type { CustomDimension } from "../custom-quantity.ts";
import { MAX_CUSTOM_MEASUREMENTS } from "../limits.ts";
import { measurementTextViolations, normalizeMeasurementText } from "../measurement-text.ts";
import { definitionValues } from "../server/custom-definition.ts";
import { measurement, measurementDefinition } from "../server/schema.ts";

/** A custom quantity measurement a seed gives a user, as `createMeasurement` would store it. */
export interface SeedMeasurement {
  /** A UUIDv7, as a client makes for `createMeasurement`. */
  id: string;
  name: string;
  description: string;
  dimension: CustomDimension;
}

/**
 * Writes `measurements` for `userId` straight to the module's tables, as the caller's transaction
 * (which carries the seed principal for history): each created at `now` with its one current
 * definition, its id from `ids`. Throws, so the seed rolls back, if a measurement breaks a rule
 * `createMeasurement` enforces, the user's custom measurements included.
 */
export async function writeSeedMeasurements(
  tx: Transaction,
  userId: string,
  measurements: readonly SeedMeasurement[],
  now: Date,
  ids: IdGenerator,
): Promise<void> {
  if (measurements.length === 0) return;
  for (const seeded of measurements) {
    const violations = measurementTextViolations(seeded);
    if (violations.length > 0) {
      throw new Error(`Seed measurement ${seeded.id} breaks a rule: ${JSON.stringify(violations)}`);
    }
  }
  const [owned] = await tx
    .select({ count: count() })
    .from(measurement)
    .where(eq(measurement.ownerId, userId));
  if ((owned?.count ?? 0) + measurements.length > MAX_CUSTOM_MEASUREMENTS) {
    throw new Error(
      `Seed measurements take the user past ${MAX_CUSTOM_MEASUREMENTS} custom measurements`,
    );
  }

  await tx.insert(measurement).values(
    measurements.map((seeded) => ({
      id: seeded.id,
      ownerId: userId,
      ...normalizeMeasurementText(seeded),
      createdAt: now,
      updatedAt: now,
    })),
  );
  await tx.insert(measurementDefinition).values(
    measurements.map((seeded) => ({
      id: ids.next(),
      measurementId: seeded.id,
      ...definitionValues({ dimension: seeded.dimension }),
      current: true,
      createdAt: now,
      updatedAt: now,
    })),
  );
}
