import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  assertVersion,
  CreateOutcome,
  defineCapability,
  expectedVersionField,
  outcome,
  staleVersion,
} from "@wellkin/core/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { definitionFields, definitionOf } from "../exercise-definition.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";
import { exerciseOutput, exerciseSummaryOutput } from "./exercise-output.ts";
import { exerciseOf, inLibraryOrder, summaryOf, vocabulariesOf } from "./exercise-reads.ts";
import {
  assertDefinition,
  definitionColumns,
  findSystemExercise,
  holds,
} from "./exercise-writes.ts";
import { setRetired } from "./retire-exercise.ts";
import { exercise } from "./schema.ts";

// How administrators maintain Wellkin's system exercises (ADR 0012): global, administrators only,
// and never reaching a user's private exercises. Users read system exercises through the
// user-scoped reads; these are the administrator's list and writes.

const SYSTEM_RULES =
  "A system exercise also needs an activity category (rule_violation `required` on `activityCategoryId`) and an equipment requirement of none or needs, not unknown (`required` on `equipmentRequirement`).";

export const listSystemExercises = defineCapability({
  id: "modules.training.listSystemExercises",
  kind: "query",
  ...ADMINISTRATOR_ONLY,
  description:
    "List Wellkin's system exercises in library order, never a user's private ones: as listExercises lists them, with each one's baseline catalogue key (null for one an administrator added). Retired ones only with includeRetired, marked by retiredAt. Administrators only.",
  input: z.strictObject({
    includeRetired: z.boolean().optional().meta({
      description: "Also list retired system exercises, to find one to restore.",
    }),
  }),
  output: z.object({
    items: z.array(
      exerciseSummaryOutput.extend({
        catalogueKey: z.string().nullable().meta({
          description:
            "The baseline catalogue key it was imported by; null for an administrator's own.",
        }),
      }),
    ),
  }),
  async handler(ctx, { includeRetired = false }) {
    const rows = await ctx.db
      .select()
      .from(exercise)
      .where(
        and(
          isNull(exercise.ownerId),
          isNull(exercise.deletedAt),
          includeRetired ? undefined : isNull(exercise.retiredAt),
        ),
      );
    const vocabularies = await vocabulariesOf(ctx, rows);
    return {
      items: inLibraryOrder(rows, vocabularies).map((row) => ({
        ...summaryOf(row, vocabularies),
        catalogueKey: row.catalogueKey,
      })),
    };
  },
});

export const createSystemExercise = defineCapability({
  id: "modules.training.createSystemExercise",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description: `Create a system exercise, which every user's library shows as a Wellkin exercise. Its input is a whole definition, as createExercise's; its catalogue key is null, so the baseline import never matches it. Idempotent on its id: a retry with the same input returns the stored exercise (outcome \`replayed\`); different input under the same id fails with conflict, and an id a private exercise has fails with not_found. Fails with rule_violation as createExercise does. ${SYSTEM_RULES} Administrators only.`,
  input: z.strictObject({
    id: z.uuidv7().meta({
      description:
        "A UUIDv7 the client makes for the new exercise. Retrying with the same id and input is safe.",
    }),
    ...definitionFields,
  }),
  output: exerciseOutput,
  async handler(ctx, { id, ...sent }) {
    const definition = definitionOf(sent);
    const [existing] = await ctx.db.select().from(exercise).where(eq(exercise.id, id));
    if (existing) {
      if (existing.ownerId !== null || existing.deletedAt !== null) {
        throw new CapabilityError(ErrorCode.NotFound, "No such system exercise", { id });
      }
      if (!holds(existing, definition)) {
        throw new CapabilityError(ErrorCode.Conflict, "A different exercise already has this id");
      }
      return outcome(
        CreateOutcome.Replayed,
        exerciseOf(existing, await vocabulariesOf(ctx, [existing])),
      );
    }

    await assertDefinition(ctx, definition, null, { system: true });
    const now = ctx.clock.now();
    const [inserted] = await ctx.db
      .insert(exercise)
      .values({
        id,
        ownerId: null,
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
    return outcome(
      CreateOutcome.Created,
      exerciseOf(inserted, await vocabulariesOf(ctx, [inserted])),
    );
  },
});

const systemExerciseId = z.uuid().meta({ description: "The system exercise's id." });

export const editSystemExercise = defineCapability({
  id: "modules.training.editSystemExercise",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description: `Replace the definition of a system exercise, retired or not, as editExercise does for a private one: every field is sent as it should be. Every user sees the change at once; users' copies of it never change. An imported exercise keeps the change: the baseline import never overwrites it. Fails with conflict if expectedVersion is not the exercise's current version, with not_found if there is no such system exercise (a private exercise can't be edited here), and with rule_violation as editExercise does. ${SYSTEM_RULES} Administrators only.`,
  input: z.strictObject({
    id: systemExerciseId,
    ...definitionFields,
    expectedVersion: expectedVersionField("exercise"),
  }),
  output: exerciseOutput,
  async handler(ctx, { id, expectedVersion, ...sent }) {
    const stored = await findSystemExercise(ctx, id);
    assertVersion("exercise", stored, expectedVersion);
    const definition = definitionOf(sent);
    await assertDefinition(ctx, definition, stored, { system: true });
    const [updated] = await ctx.db
      .update(exercise)
      .set({
        ...definitionColumns(definition),
        version: sql`${exercise.version} + 1`,
        updatedAt: ctx.clock.now(),
      })
      .where(and(eq(exercise.id, id), eq(exercise.version, stored.version)))
      .returning();
    if (!updated) throw staleVersion("exercise", stored.version + 1);
    return exerciseOf(updated, await vocabulariesOf(ctx, [updated]));
  },
});

const retirementInput = z.strictObject({
  id: systemExerciseId,
  expectedVersion: expectedVersionField("exercise"),
});

export const retireSystemExercise = defineCapability({
  id: "modules.training.retireSystemExercise",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Retire a system exercise: it leaves every user's library, but stays readable by id, marked retired, so what was trained keeps its meaning. listSystemExercises with includeRetired lists it; restore it with restoreSystemExercise. Exercises are never deleted, and the baseline import never brings a retired one back. Retiring a retired exercise changes nothing. Fails with conflict if expectedVersion is not the exercise's current version, and with not_found if there is no such system exercise. Administrators only.",
  input: retirementInput,
  output: exerciseOutput,
  handler: async (ctx, { id, expectedVersion }) =>
    setRetired(ctx, await findSystemExercise(ctx, id), expectedVersion, true),
});

export const restoreSystemExercise = defineCapability({
  id: "modules.training.restoreSystemExercise",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Restore a retired system exercise to every user's library. Restoring one that isn't retired changes nothing. Fails with conflict if expectedVersion is not the exercise's current version, and with not_found if there is no such system exercise. Administrators only.",
  input: retirementInput,
  output: exerciseOutput,
  handler: async (ctx, { id, expectedVersion }) =>
    setRetired(ctx, await findSystemExercise(ctx, id), expectedVersion, false),
});
