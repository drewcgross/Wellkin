import type { Transaction } from "@wellkin/core/server";
import { and, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { groupFields } from "../routine/group-input.ts";
import { routine, routineGroup } from "../server/schema.ts";

const seedGroup = z.strictObject({ id: z.uuid(), ...groupFields });

/** A group of Wellkin's routines a seed adds, its routines by id in order. */
export type SeedRoutineGroup = z.input<typeof seedGroup>;

/**
 * Writes `groups` straight to the module's table, as the caller's seed transaction, each created
 * at `now`, by the rules a group is saved with: throws, so the seed rolls back, on one that breaks
 * any. A group already stored under its id is left alone.
 */
export async function writeSeedRoutineGroups(
  tx: Transaction,
  groups: readonly SeedRoutineGroup[],
  now: Date,
): Promise<void> {
  if (groups.length === 0) return;
  const parsed = groups.map((group) => seedGroup.parse(group));
  const ids = [...new Set(parsed.flatMap(({ routines }) => routines))];
  const known = await tx
    .select({ id: routine.id })
    .from(routine)
    .where(and(inArray(routine.id, ids), isNull(routine.ownerId)));
  if (known.length < ids.length) {
    throw new Error("A seeded group holds a routine that isn't one of Wellkin's");
  }
  const rows = parsed.map(({ name, routines, ...group }) => {
    if (name === undefined) throw new Error("A seeded group has no name");
    return {
      ...group,
      name,
      ownerId: null,
      routineIds: routines,
      createdAt: now,
      updatedAt: now,
    };
  });
  await tx.insert(routineGroup).values(rows).onConflictDoNothing({ target: routineGroup.id });
}
