import { defineCapability } from "@wellkin/core/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { findVisibleExercise } from "./exercise-reads.ts";
import { findOwnTag } from "./personal-tag-store.ts";
import { exercisePersonalTag } from "./schema.ts";

const exerciseId = z.uuid().meta({ description: "The exercise's id." });
const tagId = z.uuid().meta({ description: "The personal tag's id." });

export const removePersonalTag = defineCapability({
  id: "modules.training.removePersonalTag",
  kind: "command",
  description:
    "Take one of the user's personal tags off an exercise. The tag itself stays, for other exercises, for routines and to put on again. Taking off a tag that isn't on changes nothing. Fails with not_found if there is no such exercise or tag, or either is another user's.",
  input: z.strictObject({ exercise: exerciseId, tag: tagId }),
  output: z.object({ exercise: exerciseId, tag: tagId }),
  async handler(ctx, input) {
    const { id: exercise } = await findVisibleExercise(ctx, input.exercise);
    const { id: tag } = await findOwnTag(ctx, input.tag);
    await ctx.db
      .delete(exercisePersonalTag)
      .where(
        and(
          eq(exercisePersonalTag.personalTagId, tag),
          eq(exercisePersonalTag.exerciseId, exercise),
        ),
      );
    return { exercise, tag };
  },
});
