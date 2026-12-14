import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  assertVersion,
  defineCapability,
  expectedVersionField,
  staleVersion,
} from "@wellkin/core/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { describeCustomMeasure } from "../custom-measure.ts";
import {
  MEASURE_DESCRIPTION_MAX_LENGTH,
  MEASURE_NAME_MAX_LENGTH,
  measureTextViolations,
} from "../measure-text.ts";
import { customMeasureOutput } from "./measure-output.ts";
import { ownMeasures, presenceOf } from "./measures.ts";
import { measure } from "./schema.ts";

/** `modules.biometrics.editMeasure`. */
export const editMeasure = defineCapability({
  id: "modules.biometrics.editMeasure",
  kind: "command",
  description:
    "Rename one of the user's custom measures and/or change its description. Fields left out keep their value. Its readings, definition and metric are unchanged: how a measure is assessed changes only through `changeMeasureDefinition`. Fails with conflict if expectedVersion is not the measure's current version, with not_found if the user has no such custom measure (standard measures cannot be edited), and with rule_violation on `name` (blank, or over 80 characters trimmed) or `description` (over 500 characters trimmed).",
  input: z.strictObject({
    id: z.string().meta({ description: "The custom measure's id." }),
    name: z
      .string()
      .optional()
      .meta({ description: `Up to ${MEASURE_NAME_MAX_LENGTH} characters; trimmed; required.` }),
    description: z
      .string()
      .optional()
      .meta({
        description: `Up to ${MEASURE_DESCRIPTION_MAX_LENGTH} characters; trimmed; may be empty.`,
      }),
    expectedVersion: expectedVersionField("measure"),
  }),
  output: customMeasureOutput,
  async handler(ctx, { id, name, description, expectedVersion }) {
    const [own] = await ownMeasures(ctx, [id]);
    if (!own) throw new CapabilityError(ErrorCode.NotFound, "No such custom measure", { id });
    assertVersion("measure", own, expectedVersion);
    const violations = measureTextViolations({ name, description });
    if (violations.length > 0) {
      throw new CapabilityError(ErrorCode.RuleViolation, "The measure breaks a rule", {
        violations,
      });
    }
    const [updated] = await ctx.db
      .update(measure)
      .set({
        ...(name === undefined ? {} : { name: name.trim() }),
        ...(description === undefined ? {} : { description: description.trim() }),
        version: sql`${measure.version} + 1`,
        updatedAt: ctx.clock.now(),
      })
      .where(and(eq(measure.id, id), eq(measure.version, own.version)))
      .returning();
    if (!updated) throw staleVersion("measure", own.version + 1);
    return describeCustomMeasure(
      {
        ...own,
        name: updated.name ?? own.name,
        description: updated.description ?? own.description,
        version: updated.version,
      },
      await presenceOf(ctx, id),
    );
  },
});
