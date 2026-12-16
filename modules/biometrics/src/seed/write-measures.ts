import type { IdGenerator, Transaction } from "@wellkin/core/server";
import { count, eq } from "drizzle-orm";
import type { CustomDimension } from "../custom-quantity.ts";
import { MAX_CUSTOM_MEASURES } from "../limits.ts";
import { measureTextViolations, normalizeMeasureText } from "../measure-text.ts";
import { definitionValues } from "../server/custom-definition.ts";
import { measure, measureDefinition } from "../server/schema.ts";

/** A custom quantity measure a seed gives a user, as `createMeasure` would store it. */
export interface SeedMeasure {
  /** A UUIDv7, as a client makes for `createMeasure`. */
  id: string;
  name: string;
  description: string;
  dimension: CustomDimension;
}

/**
 * Writes `measures` for `userId` straight to the module's tables, as the caller's transaction
 * (which carries the seed principal for history): each created at `now` with its one current
 * definition, its id from `ids`. Throws, so the seed rolls back, if a measure breaks a rule
 * `createMeasure` enforces, the user's custom measures included.
 */
export async function writeSeedMeasures(
  tx: Transaction,
  userId: string,
  measures: readonly SeedMeasure[],
  now: Date,
  ids: IdGenerator,
): Promise<void> {
  if (measures.length === 0) return;
  for (const seeded of measures) {
    const violations = measureTextViolations(seeded);
    if (violations.length > 0) {
      throw new Error(`Seed measure ${seeded.id} breaks a rule: ${JSON.stringify(violations)}`);
    }
  }
  const [owned] = await tx
    .select({ count: count() })
    .from(measure)
    .where(eq(measure.ownerId, userId));
  if ((owned?.count ?? 0) + measures.length > MAX_CUSTOM_MEASURES) {
    throw new Error(`Seed measures take the user past ${MAX_CUSTOM_MEASURES} custom measures`);
  }

  await tx.insert(measure).values(
    measures.map((seeded) => ({
      id: seeded.id,
      ownerId: userId,
      ...normalizeMeasureText(seeded),
      createdAt: now,
      updatedAt: now,
    })),
  );
  await tx.insert(measureDefinition).values(
    measures.map((seeded) => ({
      id: ids.next(),
      measureId: seeded.id,
      ...definitionValues({ dimension: seeded.dimension }),
      current: true,
      createdAt: now,
      updatedAt: now,
    })),
  );
}
