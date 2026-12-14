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
import { type CustomMeasure, describeCustomMeasure } from "../custom-measure.ts";
import { type CustomScale, normalizeScale, scaleChanges } from "../custom-scale.ts";
import {
  assertNoViolations,
  definitionFields,
  definitionValues,
  oneDefinition,
  scaleFieldViolations,
} from "./custom-definition.ts";
import { customMeasureOutput } from "./measure-output.ts";
import { ownMeasures, presenceOf } from "./measures.ts";
import { measure, measureDefinition } from "./schema.ts";

/** Why a definition change is refused: how a measure is assessed is fixed at creation. */
export const DefinitionRule = {
  ValueTypeFixed: "value_type_fixed",
  DimensionFixed: "dimension_fixed",
} as const;

/** `modules.biometrics.changeMeasureDefinition`. */
export const changeMeasureDefinition = defineCapability({
  id: "modules.biometrics.changeMeasureDefinition",
  kind: "command",
  description:
    "Change how one of the user's custom measures is assessed (ADR 0007). For a scale, send its bounds and end labels as they should be: new bounds make a new current definition, and readings already recorded keep the definition they were rated under, never rescaled; from then on the measure's metric values, charts and goals use only readings under the new one, and a goal set on the old bounds becomes unavailable. New end labels alone reword the current definition in place. A quantity's dimension cannot change, nor can a quantity become a scale or a scale a quantity: make a new measure instead. Sending a quantity's own dimension changes nothing. Every change bumps the measure's version. Fails with conflict if expectedVersion is not the measure's current version, with not_found if the user has no such custom measure (standard measures cannot be changed), with invalid_input unless exactly one of `dimension` and `scale` is sent, and with rule_violation on `scale` or `dimension` (`value_type_fixed`), `dimension` (`dimension_fixed`), `scale.max` (`not_above_min`) or `scale.lowLabel`/`scale.highLabel` (over 40 characters trimmed).",
  input: z
    .strictObject({
      id: z.string().meta({ description: "The custom measure's id." }),
      ...definitionFields,
      expectedVersion: expectedVersionField("measure"),
    })
    .superRefine(oneDefinition),
  output: customMeasureOutput,
  async handler(ctx, { id, dimension, scale: sent, expectedVersion }) {
    const [own] = await ownMeasures(ctx, [id]);
    if (!own) throw new CapabilityError(ErrorCode.NotFound, "No such custom measure", { id });
    assertVersion("measure", own, expectedVersion);

    if (own.scale === null) {
      assertNoViolations(
        sent
          ? [{ field: "scale", rule: DefinitionRule.ValueTypeFixed }]
          : dimension === own.quantity.dimension
            ? []
            : [{ field: "dimension", rule: DefinitionRule.DimensionFixed }],
      );
      return describeCustomMeasure(own, await presenceOf(ctx, id));
    }
    if (!sent) {
      throw new CapabilityError(ErrorCode.RuleViolation, "A scale stays a scale", {
        violations: [{ field: "dimension", rule: DefinitionRule.ValueTypeFixed }],
      });
    }
    assertNoViolations(scaleFieldViolations(sent));
    const next = normalizeScale(sent);
    const change = scaleChanges(own.scale, next);
    if (change === "none") return describeCustomMeasure(own, await presenceOf(ctx, id));

    const version = await bumpVersion(ctx, own);
    const definition =
      change === "bounds" ? await redefine(ctx, own, next) : await relabel(ctx, own, next);
    return describeCustomMeasure(
      { ...own, version, definition, scale: next },
      await presenceOf(ctx, id),
    );
  },
});

/** The measure's next version; a concurrent change since it was read is a conflict. */
async function bumpVersion(ctx: CapabilityContext<"user">, own: CustomMeasure) {
  const [updated] = await ctx.db
    .update(measure)
    .set({ version: sql`${measure.version} + 1`, updatedAt: ctx.clock.now() })
    .where(and(eq(measure.id, own.id), eq(measure.version, own.version)))
    .returning({ version: measure.version });
  if (!updated) throw staleVersion("measure", own.version + 1);
  return updated.version;
}

/** Retires the current definition and makes `scale` the new current one; returns its id. */
async function redefine(ctx: CapabilityContext<"user">, own: CustomMeasure, scale: CustomScale) {
  const now = ctx.clock.now();
  await ctx.db
    .update(measureDefinition)
    .set({ current: false, version: sql`${measureDefinition.version} + 1`, updatedAt: now })
    .where(eq(measureDefinition.id, own.definition));
  const id = ctx.ids.next();
  await ctx.db.insert(measureDefinition).values({
    id,
    measureId: own.id,
    ...definitionValues({ scale }),
    current: true,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

/** Rewords the current definition's end labels in place; returns its id. */
async function relabel(ctx: CapabilityContext<"user">, own: CustomMeasure, scale: CustomScale) {
  await ctx.db
    .update(measureDefinition)
    .set({
      lowLabel: scale.lowLabel,
      highLabel: scale.highLabel,
      version: sql`${measureDefinition.version} + 1`,
      updatedAt: ctx.clock.now(),
    })
    .where(and(eq(measureDefinition.id, own.definition), isNull(measureDefinition.deletedAt)));
  return own.definition;
}
