import { defineCapability } from "@wellkin/core/server";
import { and, eq, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { exerciseSummaryOutput } from "./exercise-output.ts";
import {
  findVisibleExercise,
  inLibraryOrder,
  summaryOf,
  visibleExercises,
  vocabulariesOf,
} from "./exercise-reads.ts";
import { exercise } from "./schema.ts";

/** A variation as an exercise's page lists it: as the library lists it, with its muscles. */
export const variationOutput = exerciseSummaryOutput.extend({
  muscleGroups: z.object({ primary: z.array(z.string()), secondary: z.array(z.string()) }).meta({
    description:
      "Muscle group ids it is intended to work, each primary or secondary. Both empty: no muscle information.",
  }),
});

export const listVariations = defineCapability({
  id: "modules.training.listVariations",
  kind: "query",
  description:
    "List an exercise's variations: the other exercises in its exercise family that the user may see (system exercises and the user's own), never retired ones. Empty when it has no family or is the only one in it. Ordered as the library is. For each: what listExercises gives, plus its primary and secondary muscle group ids. Sharing a family never means two exercises work the same muscles, need the same equipment or can replace each other. Works for a retired exercise too. Fails with not_found if there is no such exercise or it is another user's.",
  input: z.strictObject({ id: z.uuid().meta({ description: "The exercise's id." }) }),
  output: z.object({ items: z.array(variationOutput) }),
  async handler(ctx, { id }) {
    const open = await findVisibleExercise(ctx, id);
    if (open.familyId === null) return { items: [] };
    const rows = await visibleExercises(
      ctx,
      and(eq(exercise.familyId, open.familyId), ne(exercise.id, id), isNull(exercise.retiredAt)),
    );
    const vocabularies = await vocabulariesOf(ctx, rows);
    return {
      items: inLibraryOrder(rows, vocabularies).map((row) => ({
        ...summaryOf(row, vocabularies),
        muscleGroups: { primary: row.primaryMuscleGroups, secondary: row.secondaryMuscleGroups },
      })),
    };
  },
});
