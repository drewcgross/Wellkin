import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { findVisibleExercise } from "./exercise-reads.ts";
import {
  MAX_PERSONAL_TAGS,
  personalTagName,
  personalTagOutput,
  requiredName,
  tagToPutOn,
} from "./personal-tag-store.ts";
import { exercisePersonalTag } from "./schema.ts";

const exerciseId = z.uuid().meta({ description: "The exercise's id." });

export const addPersonalTag = defineCapability({
  id: "modules.training.addPersonalTag",
  kind: "command",
  description: `Put one of the user's personal tags on an exercise, a system exercise or one of their own, retired ones included, by the tag's name: the user's tag with that name, ignoring case, or a new one when they have none. The exercise itself never changes, and tags are private to the user: another user's tag of the same name is never matched. Putting on a tag already on changes nothing. Returns the tag. Fails with not_found if there is no such exercise or it is another user's, and with rule_violation on \`name\`: \`required\` when the name is blank, \`too_many\` when it would be a new tag and the user already has ${MAX_PERSONAL_TAGS}.`,
  input: z.strictObject({ exercise: exerciseId, name: personalTagName }),
  output: z.object({ exercise: exerciseId, tag: personalTagOutput }),
  async handler(ctx, input) {
    const name = requiredName(input.name);
    const { id: exercise } = await findVisibleExercise(ctx, input.exercise);
    const tag = await tagToPutOn(ctx, name);
    await ctx.db
      .insert(exercisePersonalTag)
      .values({
        id: ctx.ids.next(),
        personalTagId: tag.id,
        exerciseId: exercise,
        createdAt: ctx.clock.now(),
      })
      .onConflictDoNothing({
        target: [exercisePersonalTag.personalTagId, exercisePersonalTag.exerciseId],
      });
    return { exercise, tag: { id: tag.id, name: tag.name, version: tag.version } };
  },
});
