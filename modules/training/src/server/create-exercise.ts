import { CapabilityError, ErrorCode } from "@wellkin/core";
import { CreateOutcome, defineCapability, outcome } from "@wellkin/core/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { definitionFields, definitionOf, ExerciseRule } from "../exercise-definition.ts";
import { exerciseOutput } from "./exercise-output.ts";
import { exerciseOf, vocabulariesOf } from "./exercise-reads.ts";
import {
  assertDefinition,
  definitionColumns,
  holds,
  MAX_PRIVATE_EXERCISES,
} from "./exercise-writes.ts";
import { type ExerciseRow, exercise } from "./schema.ts";

export const createExercise = defineCapability({
  id: "modules.training.createExercise",
  kind: "command",
  description: `Create a private exercise, seen only by the user: only a name is required, the rest can be added later with editExercise. Its activity category and family come from getExerciseChoices, its equipment from listEquipment; its muscle groups and performance fields are Wellkin's fixed ids. Idempotent on its id: a retry with the same input returns the stored exercise (outcome \`replayed\`); different input under the same id fails with conflict, and an id another user's exercise has fails with not_found. Fails with rule_violation on \`name\` (\`required\`), on \`activityCategoryId\`, \`familyId\`, \`muscleGroups\`, \`performanceFields\` or \`equipmentRequirement\` (\`unknown\`, or \`retired\`: a retired item is never chosen anew), on \`muscleGroups\` (\`both\`: primary and secondary), \`equipmentRequirement\` (\`repeated\`: an item in two needs), \`loadBasis\` (\`without_load\`), \`distanceScale\` (\`without_distance\`), and on \`id\` (\`too_many\`) when the user already has ${MAX_PRIVATE_EXERCISES} exercises.`,
  input: z.strictObject({
    id: z.uuidv7().meta({
      description:
        "A UUIDv7 the client makes for the new exercise. Retrying with the same id and input is safe: it creates the exercise once.",
    }),
    ...definitionFields,
  }),
  output: exerciseOutput,
  async handler(ctx, { id, ...sent }) {
    const definition = definitionOf(sent);
    const describe = async (row: ExerciseRow) => exerciseOf(row, await vocabulariesOf(ctx, [row]));
    const [existing] = await ctx.db.select().from(exercise).where(eq(exercise.id, id));
    if (existing) {
      if (existing.ownerId !== ctx.userId || existing.deletedAt !== null) {
        throw new CapabilityError(ErrorCode.NotFound, "No such exercise", { id });
      }
      if (!holds(existing, definition)) {
        throw new CapabilityError(ErrorCode.Conflict, "A different exercise already has this id");
      }
      return outcome(CreateOutcome.Replayed, await describe(existing));
    }

    await assertDefinition(ctx, definition, null);
    const [owned] = await ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(exercise)
      .where(eq(exercise.ownerId, ctx.userId));
    if ((owned?.count ?? 0) >= MAX_PRIVATE_EXERCISES) {
      throw new CapabilityError(ErrorCode.RuleViolation, "Too many exercises", {
        violations: [{ field: "id", rule: ExerciseRule.TooMany }],
      });
    }
    const now = ctx.clock.now();
    const [inserted] = await ctx.db
      .insert(exercise)
      .values({
        id,
        ownerId: ctx.userId,
        ...definitionColumns(definition),
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .returning();
    if (!inserted) {
      // A concurrent call with the same id stored it first.
      throw new CapabilityError(ErrorCode.Conflict, "An exercise was just created with this id");
    }
    return outcome(CreateOutcome.Created, await describe(inserted));
  },
});
