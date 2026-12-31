import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { findVisibleRoutine } from "./routine-reads.ts";
import {
  MAX_PERSONAL_TAGS,
  personalTagName,
  personalTagOutput,
  requiredName,
  tagToPutOn,
} from "./personal-tag-store.ts";
import { routinePersonalTag } from "./schema.ts";

const routineId = z.uuid().meta({ description: "The routine's id." });

export const addRoutinePersonalTag = defineCapability({
  id: "modules.training.addRoutinePersonalTag",
  kind: "command",
  description: `Put one of the user's personal tags on a routine, a Wellkin routine or one of their own, retired and not ready ones included, by the tag's name: the user's tag with that name, ignoring case, or a new one when they have none. A user has one set of tags, for exercises and routines alike. The routine itself never changes, and tags are private to the user: another user's tag of the same name is never matched. Putting on a tag already on changes nothing. Returns the tag. Fails with not_found if there is no such routine or it is another user's, and with rule_violation on \`name\`: \`required\` when the name is blank, \`too_many\` when it would be a new tag and the user already has ${MAX_PERSONAL_TAGS}.`,
  input: z.strictObject({ routine: routineId, name: personalTagName }),
  output: z.object({ routine: routineId, tag: personalTagOutput }),
  async handler(ctx, input) {
    const name = requiredName(input.name);
    const { id: routine } = await findVisibleRoutine(ctx, input.routine);
    const tag = await tagToPutOn(ctx, name);
    await ctx.db
      .insert(routinePersonalTag)
      .values({
        id: ctx.ids.next(),
        personalTagId: tag.id,
        routineId: routine,
        createdAt: ctx.clock.now(),
      })
      .onConflictDoNothing({
        target: [routinePersonalTag.personalTagId, routinePersonalTag.routineId],
      });
    return { routine, tag: { id: tag.id, name: tag.name, version: tag.version } };
  },
});
