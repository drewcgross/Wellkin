import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { findVisibleExercise } from "./exercise-reads.ts";
import {
  assertRoomForAnotherTag,
  findTagNamed,
  MAX_PERSONAL_TAGS,
  personalTagName,
  personalTagOutput,
  requiredName,
} from "./personal-tag-store.ts";
import { exercisePersonalTag, personalTag } from "./schema.ts";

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
    if (!(await findTagNamed(ctx, name))) await assertRoomForAnotherTag(ctx);
    const now = ctx.clock.now();
    // A concurrent add of the same name may create it first: then the second finds it.
    await ctx.db
      .insert(personalTag)
      .values({ id: ctx.ids.next(), ownerId: ctx.userId, name, createdAt: now, updatedAt: now })
      .onConflictDoNothing();
    const tag = await findTagNamed(ctx, name);
    if (!tag) throw new Error("A personal tag just written can't be found");
    await ctx.db
      .insert(exercisePersonalTag)
      .values({ id: ctx.ids.next(), personalTagId: tag.id, exerciseId: exercise, createdAt: now })
      .onConflictDoNothing({
        target: [exercisePersonalTag.personalTagId, exercisePersonalTag.exerciseId],
      });
    return { exercise, tag: { id: tag.id, name: tag.name, version: tag.version } };
  },
});
