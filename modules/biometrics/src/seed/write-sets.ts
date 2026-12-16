import type { Transaction } from "@wellkin/core/server";
import { and, count, eq, isNull, max } from "drizzle-orm";
import { type BiometricsConfig, configuredMeasurements, type MeasurementId } from "../catalogue.ts";
import { MAX_CHECK_INS, MAX_TRACKING_GROUPS } from "../limits.ts";
import { storeProvidedFor } from "../server/check-in.ts";
import { setDescription, setName } from "../server/measurement-set.ts";
import { checkIn, trackingGroup } from "../server/schema.ts";

/**
 * A check-in or tracking group a seed gives a user, as `createCheckIn` or `createTrackingGroup`
 * would store it. Its members are standard measurements, which every user can see and record.
 */
export interface SeedSet {
  /** A UUIDv7, as a client makes for the create. */
  id: string;
  name: string;
  description?: string;
  members: readonly MeasurementId[];
}

type SetTable = typeof checkIn | typeof trackingGroup;

/**
 * Writes `sets` for `userId` to `table` after the user's live ones, in order, each created at
 * `now`. Throws, so the seed rolls back, if a set breaks a rule its create enforces, `limit`
 * included.
 */
async function writeSets(
  tx: Transaction,
  table: SetTable,
  {
    userId,
    sets,
    now,
    limit,
    what,
  }: {
    userId: string;
    sets: readonly SeedSet[];
    now: Date;
    limit: number;
    what: string;
  },
): Promise<void> {
  if (sets.length === 0) return;
  const rows = sets.map((seeded) => {
    const name = setName.safeParse(seeded.name);
    const description = setDescription.optional().safeParse(seeded.description);
    if (!name.success || !description.success) {
      throw new Error(`Seed ${what} ${seeded.id} breaks a rule of its create`);
    }
    return {
      id: seeded.id,
      userId,
      name: name.data,
      // Left out, the description was never given: null, unlike an empty one the user chose.
      description: description.data ?? null,
      members: [...seeded.members],
      createdAt: now,
      updatedAt: now,
    };
  });
  const [live] = await tx
    .select({ count: count(), last: max(table.position) })
    .from(table)
    .where(and(eq(table.userId, userId), isNull(table.deletedAt)));
  if ((live?.count ?? 0) + sets.length > limit) {
    throw new Error(`Seed ${what}s take the user past ${limit}`);
  }
  const first = (live?.last ?? -1) + 1;
  await tx.insert(table).values(rows.map((row, index) => ({ ...row, position: first + index })));
}

/**
 * Writes `checkIns` for `userId` straight to the module's tables, as the caller's transaction
 * (which carries the seed principal for history): the provided check-ins first, as every check-in
 * command stores them, then these after the user's others. Throws, so the seed rolls back, if one
 * breaks a rule `createCheckIn` enforces, the user's limit included.
 */
export async function writeSeedCheckIns(
  tx: Transaction,
  userId: string,
  checkIns: readonly SeedSet[],
  now: Date,
  config: BiometricsConfig = {},
): Promise<void> {
  await storeProvidedFor(tx, configuredMeasurements(config), userId, now);
  await writeSets(tx, checkIn, {
    userId,
    sets: checkIns,
    now,
    limit: MAX_CHECK_INS,
    what: "check-in",
  });
}

/**
 * Writes `groups` for `userId` straight to the module's tables, as the caller's transaction (which
 * carries the seed principal for history), after the user's others. Throws, so the seed rolls
 * back, if one breaks a rule `createTrackingGroup` enforces, the user's limit included.
 */
export function writeSeedTrackingGroups(
  tx: Transaction,
  userId: string,
  groups: readonly SeedSet[],
  now: Date,
): Promise<void> {
  return writeSets(tx, trackingGroup, {
    userId,
    sets: groups,
    now,
    limit: MAX_TRACKING_GROUPS,
    what: "tracking group",
  });
}
