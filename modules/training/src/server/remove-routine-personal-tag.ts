import { defineCapability } from "@wellkin/core/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { findVisibleRoutine } from "./routine-reads.ts";
import { findOwnTag } from "./personal-tag-store.ts";
import { routinePersonalTag } from "./schema.ts";

const routineId = z.uuid().meta({ description: "The routine's id." });
const tagId = z.uuid().meta({ description: "The personal tag's id." });

export const removeRoutinePersonalTag = defineCapability({
  id: "modules.training.removeRoutinePersonalTag",
  kind: "command",
  description:
    "Take one of the user's personal tags off a routine. The tag itself stays, for other routines, for exercises and to put on again. Taking off a tag that isn't on changes nothing. Fails with not_found if there is no such routine or tag, or either is another user's.",
  input: z.strictObject({ routine: routineId, tag: tagId }),
  output: z.object({ routine: routineId, tag: tagId }),
  async handler(ctx, input) {
    const { id: routine } = await findVisibleRoutine(ctx, input.routine);
    const { id: tag } = await findOwnTag(ctx, input.tag);
    await ctx.db
      .delete(routinePersonalTag)
      .where(
        and(eq(routinePersonalTag.personalTagId, tag), eq(routinePersonalTag.routineId, routine)),
      );
    return { routine, tag };
  },
});
