import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  assertVersion,
  defineCapability,
  expectedVersionField,
  staleVersion,
} from "@wellkin/core/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { describeCustomMeasurement } from "../custom-measurement.ts";
import {
  MEASUREMENT_DESCRIPTION_MAX_LENGTH,
  MEASUREMENT_NAME_MAX_LENGTH,
  measurementTextViolations,
} from "../measurement-text.ts";
import { customMeasurementOutput } from "./measurement-output.ts";
import { ownMeasurements, presenceOf } from "./measurements.ts";
import { measurement } from "./schema.ts";

/** `modules.biometrics.editMeasurement`. */
export const editMeasurement = defineCapability({
  id: "modules.biometrics.editMeasurement",
  kind: "command",
  description:
    "Rename one of the user's custom measurements and/or change its description. Fields left out keep their value. Its readings, definition and metric are unchanged: how a measurement is assessed changes only through `changeMeasurementDefinition`. Fails with conflict if expectedVersion is not the measurement's current version, with not_found if the user has no such custom measurement (standard measurements cannot be edited), and with rule_violation on `name` (blank, or over 80 characters trimmed) or `description` (over 500 characters trimmed).",
  input: z.strictObject({
    id: z.string().meta({ description: "The custom measurement's id." }),
    name: z
      .string()
      .optional()
      .meta({ description: `Up to ${MEASUREMENT_NAME_MAX_LENGTH} characters; trimmed; required.` }),
    description: z
      .string()
      .optional()
      .meta({
        description: `Up to ${MEASUREMENT_DESCRIPTION_MAX_LENGTH} characters; trimmed; may be empty.`,
      }),
    expectedVersion: expectedVersionField("measurement"),
  }),
  output: customMeasurementOutput,
  async handler(ctx, { id, name, description, expectedVersion }) {
    const [own] = await ownMeasurements(ctx, [id]);
    if (!own) throw new CapabilityError(ErrorCode.NotFound, "No such custom measurement", { id });
    assertVersion("measurement", own, expectedVersion);
    const violations = measurementTextViolations({ name, description });
    if (violations.length > 0) {
      throw new CapabilityError(ErrorCode.RuleViolation, "The measurement breaks a rule", {
        violations,
      });
    }
    const [updated] = await ctx.db
      .update(measurement)
      .set({
        ...(name === undefined ? {} : { name: name.trim() }),
        ...(description === undefined ? {} : { description: description.trim() }),
        version: sql`${measurement.version} + 1`,
        updatedAt: ctx.clock.now(),
      })
      .where(and(eq(measurement.id, id), eq(measurement.version, own.version)))
      .returning();
    if (!updated) throw staleVersion("measurement", own.version + 1);
    return describeCustomMeasurement(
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
