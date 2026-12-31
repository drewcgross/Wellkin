import type { CapabilityContext } from "@wellkin/core/server";
import {
  assertVersion,
  defineCapability,
  expectedVersionField,
  staleVersion,
} from "@wellkin/core/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { type Routine, routineOutput } from "./routine-output.ts";
import { describeRoutine } from "./routine-reads.ts";
import { findOwnRoutine } from "./routine-writes.ts";
import { type RoutineRow, routine } from "./schema.ts";

// Retiring is how a routine leaves the list: there is no delete, as what was trained must
// keep its meaning. Nothing else about it changes, so restoring puts it back as it was. These are
// the user's own; administrators retire Wellkin's in `system-routines.ts`.

const input = z.strictObject({
  id: z.uuid().meta({ description: "The private routine's id." }),
  expectedVersion: expectedVersionField("routine"),
});

/** Sets or clears `stored`'s retirement, if it is at `expectedVersion`; one already so is left. */
export async function setRetired(
  ctx: CapabilityContext,
  stored: RoutineRow,
  expectedVersion: number,
  retired: boolean,
): Promise<Routine> {
  assertVersion("routine", stored, expectedVersion);
  if ((stored.retiredAt !== null) === retired) return describeRoutine(ctx, stored);
  const now = ctx.clock.now();
  const [updated] = await ctx.db
    .update(routine)
    .set({ retiredAt: retired ? now : null, version: sql`${routine.version} + 1`, updatedAt: now })
    .where(and(eq(routine.id, stored.id), eq(routine.version, stored.version)))
    .returning();
  if (!updated) throw staleVersion("routine", stored.version + 1);
  return describeRoutine(ctx, updated);
}

export const retireRoutine = defineCapability({
  id: "modules.training.retireRoutine",
  kind: "command",
  description:
    "Retire one of the user's private routines: listRoutines leaves it out unless includeRetired asks for it or it is a favourite, and getRoutine still reads it, marked by retiredAt. Its steps, favourite and personal tags stay, and copies made of it don't change. Restore it with restoreRoutine. Routines are never deleted. Retiring a retired routine changes nothing. Fails with conflict if expectedVersion is not the routine's current version, and with not_found if the user has no such private routine (Wellkin's can't be retired here).",
  input,
  output: routineOutput,
  handler: async (ctx, { id, expectedVersion }) =>
    setRetired(ctx, await findOwnRoutine(ctx, id), expectedVersion, true),
});

export const restoreRoutine = defineCapability({
  id: "modules.training.restoreRoutine",
  kind: "command",
  description:
    "Restore one of the user's retired private routines, as it was. Restoring one that isn't retired changes nothing. Fails with conflict if expectedVersion is not the routine's current version, and with not_found if the user has no such private routine.",
  input,
  output: routineOutput,
  handler: async (ctx, { id, expectedVersion }) =>
    setRetired(ctx, await findOwnRoutine(ctx, id), expectedVersion, false),
});
