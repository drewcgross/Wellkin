import { defineCapability } from "@wellkin/core/server";
import { eq, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { exerciseSummaryOutput } from "./exercise-output.ts";
import { inLibraryOrder, summaryOf, visibleExercises, vocabulariesOf } from "./exercise-reads.ts";
import { MAX_PRIVATE_EXERCISES, MAX_SYSTEM_EXERCISES } from "./exercise-writes.ts";
import { exercise } from "./schema.ts";

export const listExercises = defineCapability({
  id: "modules.training.listExercises",
  kind: "query",
  description: `List the exercises in the user's library: Wellkin's system exercises and the user's own private exercises, never retired ones unless includeRetired asks for the user's own. Ordered by activity category (strength, cardio and so on, in the categories' order; exercises with none last), then by name. For each: its id, name, alternate names, origin (system or private), activity category, and equipment requirement (unknown, none, or needs, each met by any one of its equipment alternatives). Unpaged: there are at most ${MAX_SYSTEM_EXERCISES} system exercises and ${MAX_PRIVATE_EXERCISES} of the user's own. Listing an exercise never means it is recommended or suitable.`,
  input: z.strictObject({
    includeRetired: z.boolean().optional().meta({
      description:
        "Also list the user's own retired exercises, marked by retiredAt, to find one to restore. Retired system exercises are never listed.",
    }),
  }),
  output: z.object({ items: z.array(exerciseSummaryOutput) }),
  async handler(ctx, { includeRetired = false }) {
    const rows = await visibleExercises(
      ctx,
      includeRetired
        ? or(isNull(exercise.retiredAt), eq(exercise.ownerId, ctx.userId))
        : isNull(exercise.retiredAt),
    );
    const vocabularies = await vocabulariesOf(ctx, rows);
    return { items: inLibraryOrder(rows, vocabularies).map((row) => summaryOf(row, vocabularies)) };
  },
});
