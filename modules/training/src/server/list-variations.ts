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

export const listVariations = defineCapability({
  id: "modules.training.listVariations",
  kind: "query",
  description:
    "List an exercise's variations: the other exercises in its exercise family that the user may see (system exercises and the user's own), never retired ones. Empty when it has no family or is the only one in it. Ordered as the library is. For each: what listExercises gives, its muscle group ids included. Sharing a family never means two exercises work the same muscles, need the same equipment or can replace each other. Works for a retired exercise too. Fails with not_found if there is no such exercise or it is another user's.",
  input: z.strictObject({ id: z.uuid().meta({ description: "The exercise's id." }) }),
  output: z.object({ items: z.array(exerciseSummaryOutput) }),
  async handler(ctx, { id }) {
    const open = await findVisibleExercise(ctx, id);
    if (open.familyId === null) return { items: [] };
    const rows = await visibleExercises(
      ctx,
      and(eq(exercise.familyId, open.familyId), ne(exercise.id, id), isNull(exercise.retiredAt)),
    );
    const vocabularies = await vocabulariesOf(ctx, rows);
    return {
      items: inLibraryOrder(rows, vocabularies).map((row) => summaryOf(row, vocabularies)),
    };
  },
});
