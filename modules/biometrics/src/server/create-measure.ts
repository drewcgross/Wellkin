import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
} from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { describeCustomMeasure } from "../custom-measure.ts";
import { CUSTOM_DIMENSIONS, customQuantity } from "../custom-quantity.ts";
import {
  MEASURE_DESCRIPTION_MAX_LENGTH,
  MEASURE_NAME_MAX_LENGTH,
  measureTextViolations,
  normalizeMeasureText,
} from "../measure-text.ts";
import { customMeasureOutput } from "./measure-output.ts";
import { customMeasureFrom, hasReadings, type MeasureRow, ownMeasures } from "./measures.ts";
import { measure, measureDefinition, ValueType } from "./schema.ts";

const input = z.strictObject({
  id: z.uuidv7().meta({
    description:
      "A UUIDv7 the caller makes for the new measure. Retrying with the same id and input is safe: it creates the measure once.",
  }),
  name: z
    .string()
    .meta({ description: `Up to ${MEASURE_NAME_MAX_LENGTH} characters; trimmed; required.` }),
  description: z.string().meta({
    description: `What it measures and why it matters. Up to ${MEASURE_DESCRIPTION_MAX_LENGTH} characters; trimmed; may be empty.`,
  }),
  dimension: z.enum(CUSTOM_DIMENSIONS).meta({
    description:
      "What its values measure; they are entered in any unit of it and stored in its canonical unit. `count` is a unitless number of things. Not a derived measure's dimension (`body-mass-index`, `ratio`).",
  }),
});
type Input = z.infer<typeof input>;

/** `modules.biometrics.createMeasure`. */
export const createMeasure = defineCapability({
  id: "modules.biometrics.createMeasure",
  kind: "command",
  description:
    "Create a custom quantity measure (e.g. discomfort in the left shoulder) that only the user sees: a name, one description, and the dimension of its values. It is listed with the standard measures and recorded, charted and used in goals like them, as the metric `modules.biometrics.<id>`. Its readings must be finite and within broad sanity bounds for the dimension; a count is never negative. Idempotent on the caller-made id: a retry with the same input returns the stored measure (outcome `replayed`); different input under the same id fails with conflict. Fails with rule_violation on `name` (blank, or over 80 characters trimmed) or `description` (over 500 characters trimmed).",
  input,
  output: customMeasureOutput,
  async handler(ctx, sent) {
    const text = normalizeMeasureText(sent);
    const existing = await findMeasure(ctx, sent.id);
    if (existing) return replayOrConflict(ctx, existing, { ...sent, ...text });

    const violations = measureTextViolations(sent);
    if (violations.length > 0) {
      throw new CapabilityError(ErrorCode.RuleViolation, "The measure breaks a rule", {
        violations,
      });
    }
    const now = ctx.clock.now();
    const [inserted] = await ctx.db
      .insert(measure)
      .values({ id: sent.id, ownerId: ctx.userId, ...text, createdAt: now, updatedAt: now })
      .onConflictDoNothing()
      .returning();
    if (!inserted) {
      // A concurrent call with the same id stored it first.
      const raced = await findMeasure(ctx, sent.id);
      if (!raced) throw new Error(`Measure ${sent.id} conflicted on insert but cannot be found`);
      return replayOrConflict(ctx, raced, { ...sent, ...text });
    }
    const quantity = customQuantity(sent.dimension);
    await ctx.db.insert(measureDefinition).values({
      id: ctx.ids.next(),
      measureId: sent.id,
      valueType: ValueType.Quantity,
      canonicalUnit: quantity.canonicalUnit,
      current: true,
      createdAt: now,
      updatedAt: now,
    });
    const created = describeCustomMeasure(customMeasureFrom(inserted, quantity), false);
    return outcome(CreateOutcome.Created, created);
  },
});

async function findMeasure(ctx: CapabilityContext<"user">, id: string) {
  const [row] = await ctx.db.select().from(measure).where(eq(measure.id, id));
  return row;
}

/**
 * A retry of the same create replays it; anything else under that id is a conflict, including a
 * measure edited since or another user's: what is stored no longer is what was sent.
 */
async function replayOrConflict(ctx: CapabilityContext<"user">, row: MeasureRow, sent: Input) {
  const [own] = row.ownerId === ctx.userId ? await ownMeasures(ctx, [row.id]) : [];
  const same =
    own !== undefined &&
    own.name === sent.name &&
    own.description === sent.description &&
    own.quantity.dimension === sent.dimension;
  if (!same) {
    throw new CapabilityError(ErrorCode.Conflict, "A different measure already has this id");
  }
  return outcome(
    CreateOutcome.Replayed,
    describeCustomMeasure(own, await hasReadings(ctx, row.id)),
  );
}
