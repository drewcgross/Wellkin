import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  assertVersion,
  type CapabilityContext,
  defineCapability,
  expectedVersionField,
  staleVersion,
} from "@wellkin/core/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { type CustomMeasurement, describeCustomMeasurement } from "../custom-measurement.ts";
import { type CustomScale, normalizeScale, scaleChanges } from "../custom-scale.ts";
import {
  assertNoViolations,
  definitionFields,
  definitionValues,
  oneDefinition,
  scaleFieldViolations,
} from "./custom-definition.ts";
import { customMeasurementOutput } from "./measurement-output.ts";
import { ownMeasurements, presenceOf } from "./measurements.ts";
import { measurement, measurementDefinition } from "./schema.ts";

/** Why a definition change is refused: how a measurement is assessed is fixed at creation. */
export const DefinitionRule = {
  ValueTypeFixed: "value_type_fixed",
  DimensionFixed: "dimension_fixed",
} as const;

/** `modules.biometrics.changeMeasurementDefinition`. */
export const changeMeasurementDefinition = defineCapability({
  id: "modules.biometrics.changeMeasurementDefinition",
  kind: "command",
  description:
    "Change how one of the user's custom measurements is assessed (ADR 0007). For a scale, send its bounds and end labels as they should be: new bounds make a new current definition, and readings already recorded keep the definition they were rated under, never rescaled; from then on the measurement's metric values, charts and goals use only readings under the new one, and a goal set on the old bounds becomes unavailable. New end labels alone reword the current definition in place. A quantity's dimension cannot change, nor can a quantity become a scale or a scale a quantity: make a new measurement instead. Sending a quantity's own dimension changes nothing. Every change bumps the measurement's version. Fails with conflict if expectedVersion is not the measurement's current version, with not_found if the user has no such custom measurement (standard measurements cannot be changed), with invalid_input unless exactly one of `dimension` and `scale` is sent, and with rule_violation on `scale` or `dimension` (`value_type_fixed`), `dimension` (`dimension_fixed`), `scale.max` (`not_above_min`) or `scale.lowLabel`/`scale.highLabel` (over 40 characters trimmed).",
  input: z
    .strictObject({
      id: z.string().meta({ description: "The custom measurement's id." }),
      ...definitionFields,
      expectedVersion: expectedVersionField("measurement"),
    })
    .superRefine(oneDefinition),
  output: customMeasurementOutput,
  async handler(ctx, { id, dimension, scale: sent, expectedVersion }) {
    const [own] = await ownMeasurements(ctx, [id]);
    if (!own) throw new CapabilityError(ErrorCode.NotFound, "No such custom measurement", { id });
    assertVersion("measurement", own, expectedVersion);

    if (own.scale === null) {
      assertNoViolations(
        sent
          ? [{ field: "scale", rule: DefinitionRule.ValueTypeFixed }]
          : dimension === own.quantity.dimension
            ? []
            : [{ field: "dimension", rule: DefinitionRule.DimensionFixed }],
      );
      return describeCustomMeasurement(own, await presenceOf(ctx, id));
    }
    if (!sent) {
      throw new CapabilityError(ErrorCode.RuleViolation, "A scale stays a scale", {
        violations: [{ field: "dimension", rule: DefinitionRule.ValueTypeFixed }],
      });
    }
    assertNoViolations(scaleFieldViolations(sent));
    const next = normalizeScale(sent);
    const change = scaleChanges(own.scale, next);
    if (change === "none") return describeCustomMeasurement(own, await presenceOf(ctx, id));

    const version = await bumpVersion(ctx, own);
    const definition =
      change === "bounds" ? await redefine(ctx, own, next) : await relabel(ctx, own, next);
    return describeCustomMeasurement(
      { ...own, version, definition, scale: next },
      await presenceOf(ctx, id),
    );
  },
});

/** The measurement's next version; a concurrent change since it was read is a conflict. */
async function bumpVersion(ctx: CapabilityContext<"user">, own: CustomMeasurement) {
  const [updated] = await ctx.db
    .update(measurement)
    .set({ version: sql`${measurement.version} + 1`, updatedAt: ctx.clock.now() })
    .where(and(eq(measurement.id, own.id), eq(measurement.version, own.version)))
    .returning({ version: measurement.version });
  if (!updated) throw staleVersion("measurement", own.version + 1);
  return updated.version;
}

/** Retires the current definition and makes `scale` the new current one; returns its id. */
async function redefine(
  ctx: CapabilityContext<"user">,
  own: CustomMeasurement,
  scale: CustomScale,
) {
  const now = ctx.clock.now();
  await ctx.db
    .update(measurementDefinition)
    .set({ current: false, version: sql`${measurementDefinition.version} + 1`, updatedAt: now })
    .where(eq(measurementDefinition.id, own.definition));
  const id = ctx.ids.next();
  await ctx.db.insert(measurementDefinition).values({
    id,
    measurementId: own.id,
    ...definitionValues({ scale }),
    current: true,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

/** Rewords the current definition's end labels in place; returns its id. */
async function relabel(ctx: CapabilityContext<"user">, own: CustomMeasurement, scale: CustomScale) {
  await ctx.db
    .update(measurementDefinition)
    .set({
      lowLabel: scale.lowLabel,
      highLabel: scale.highLabel,
      version: sql`${measurementDefinition.version} + 1`,
      updatedAt: ctx.clock.now(),
    })
    .where(
      and(eq(measurementDefinition.id, own.definition), isNull(measurementDefinition.deletedAt)),
    );
  return own.definition;
}
