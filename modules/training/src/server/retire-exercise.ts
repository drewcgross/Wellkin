import type { CapabilityContext } from "@wellkin/core/server";
import {
  assertVersion,
  defineCapability,
  expectedVersionField,
  staleVersion,
} from "@wellkin/core/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { type Exercise, exerciseOutput } from "./exercise-output.ts";
import { exerciseOf, vocabulariesOf } from "./exercise-reads.ts";
import { findOwnExercise } from "./exercise-writes.ts";
import { exercise } from "./schema.ts";

// Retiring is how a private exercise leaves the library: there is no delete, as what was trained
// must keep its meaning. Restoring undoes it.

const input = z.strictObject({
  id: z.uuid().meta({ description: "The private exercise's id." }),
  expectedVersion: expectedVersionField("exercise"),
});

/** Sets or clears the exercise's retirement; one already so is returned as it is. */
async function setRetired(
  ctx: CapabilityContext<"user">,
  { id, expectedVersion }: z.infer<typeof input>,
  retired: boolean,
): Promise<Exercise> {
  const stored = await findOwnExercise(ctx, id);
  assertVersion("exercise", stored, expectedVersion);
  if ((stored.retiredAt !== null) === retired) {
    return exerciseOf(stored, await vocabulariesOf(ctx, [stored]));
  }
  const now = ctx.clock.now();
  const [updated] = await ctx.db
    .update(exercise)
    .set({ retiredAt: retired ? now : null, version: sql`${exercise.version} + 1`, updatedAt: now })
    .where(and(eq(exercise.id, id), eq(exercise.version, stored.version)))
    .returning();
  if (!updated) throw staleVersion("exercise", stored.version + 1);
  return exerciseOf(updated, await vocabulariesOf(ctx, [updated]));
}

export const retireExercise = defineCapability({
  id: "modules.training.retireExercise",
  kind: "command",
  description:
    "Retire one of the user's private exercises: it leaves the library's list, but stays readable by id with getExercise, marked retired, and listExercises with includeRetired shows it. Restore it with restoreExercise. Exercises are never deleted. Retiring a retired exercise changes nothing. Fails with conflict if expectedVersion is not the exercise's current version, and with not_found if the user has no such private exercise (system exercises can't be retired here).",
  input,
  output: exerciseOutput,
  handler: (ctx, sent) => setRetired(ctx, sent, true),
});

export const restoreExercise = defineCapability({
  id: "modules.training.restoreExercise",
  kind: "command",
  description:
    "Restore one of the user's retired private exercises to the library. Restoring one that isn't retired changes nothing. Fails with conflict if expectedVersion is not the exercise's current version, and with not_found if the user has no such private exercise.",
  input,
  output: exerciseOutput,
  handler: (ctx, sent) => setRetired(ctx, sent, false),
});
