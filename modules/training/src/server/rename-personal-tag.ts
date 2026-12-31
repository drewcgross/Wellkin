import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  assertVersion,
  defineCapability,
  expectedVersionField,
  staleVersion,
} from "@wellkin/core/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import {
  findOwnTag,
  findTagNamed,
  personalTagName,
  personalTagOutput,
  requiredName,
} from "./personal-tag-store.ts";
import { personalTag } from "./schema.ts";

export const renamePersonalTag = defineCapability({
  id: "modules.training.renamePersonalTag",
  kind: "command",
  description:
    "Rename one of the user's personal tags. Its exercises and routines refer to it, so the new name applies everywhere it is on. Fails with not_found if the user has no such tag, with conflict if expectedVersion is not its current version, and with rule_violation on `name`: `required` when blank, `name_taken` when another of the user's tags has the name, ignoring case.",
  input: z.strictObject({
    tag: z.uuid().meta({ description: "The personal tag's id." }),
    name: personalTagName,
    expectedVersion: expectedVersionField("personal tag"),
  }),
  output: personalTagOutput,
  async handler(ctx, input) {
    const name = requiredName(input.name);
    const own = await findOwnTag(ctx, input.tag);
    assertVersion("personal tag", own, input.expectedVersion);
    const namesake = await findTagNamed(ctx, name);
    if (namesake && namesake.id !== own.id) {
      throw new CapabilityError(ErrorCode.RuleViolation, "Another personal tag has the name", {
        violations: [{ field: "name", rule: "name_taken" }],
      });
    }
    const [renamed] = await ctx.db
      .update(personalTag)
      .set({ name, version: sql`${personalTag.version} + 1`, updatedAt: ctx.clock.now() })
      .where(and(eq(personalTag.id, own.id), eq(personalTag.version, own.version)))
      .returning();
    if (!renamed) throw staleVersion("personal tag", own.version + 1);
    return { id: renamed.id, name: renamed.name, version: renamed.version };
  },
});
