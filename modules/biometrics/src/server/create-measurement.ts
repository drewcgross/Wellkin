import type { CustomDimension } from "../custom-quantity.ts";
import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
} from "@wellkin/core/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { describeCustomMeasurement, NO_READINGS } from "../custom-measurement.ts";
import { type CustomScale, normalizeScale } from "../custom-scale.ts";
import { MAX_CUSTOM_MEASUREMENTS, TOO_MANY } from "../limits.ts";
import {
  MEASUREMENT_DESCRIPTION_MAX_LENGTH,
  MEASUREMENT_NAME_MAX_LENGTH,
  measurementTextViolations,
  normalizeMeasurementText,
} from "../measurement-text.ts";
import {
  assertNoViolations,
  definitionFields,
  definitionValues,
  oneDefinition,
  scaleFieldViolations,
} from "./custom-definition.ts";
import { customMeasurementOutput } from "./measurement-output.ts";
import {
  customMeasurementFrom,
  type MeasurementRow,
  ownMeasurements,
  presenceOf,
} from "./measurements.ts";
import { replayOrConflict } from "./replay.ts";
import { tooMany } from "./rules.ts";
import { measurement, measurementDefinition } from "./schema.ts";

const input = z
  .strictObject({
    id: z.uuidv7().meta({
      description:
        "A UUIDv7 the client makes for the new measurement. Retrying with the same id and input is safe: it creates the measurement once.",
    }),
    name: z
      .string()
      .meta({ description: `Up to ${MEASUREMENT_NAME_MAX_LENGTH} characters; trimmed; required.` }),
    description: z.string().meta({
      description: `What it measures and why it matters. Up to ${MEASUREMENT_DESCRIPTION_MAX_LENGTH} characters; trimmed; may be empty.`,
    }),
    ...definitionFields,
  })
  .superRefine(oneDefinition);

/** What a create stores, normalized: either a quantity's dimension or a scale. */
type Sent = { id: string; name: string; description: string } & (
  | { dimension: CustomDimension; scale?: undefined }
  | { dimension?: undefined; scale: CustomScale }
);

/** `modules.biometrics.createMeasurement`. */
export const createMeasurement = defineCapability({
  id: "modules.biometrics.createMeasurement",
  kind: "command",
  description: `Create a custom measurement (e.g. discomfort in the left shoulder) that only the user sees: a name, one description, and how it is assessed: either a quantity of one dimension or a bounded scale of whole numbers with optional end labels. It is listed with the standard measurements and recorded, charted and used in goals like them, as the metric \`modules.biometrics.<id>\`. A quantity's readings must be finite and within broad sanity bounds for the dimension (a count is a whole number, never negative); a scale's must be whole numbers within its bounds. Idempotent on its id: a retry with the same input returns the stored measurement (outcome \`replayed\`); different input under the same id fails with conflict, and an id another user's measurement has fails with not_found. Fails with invalid_input unless exactly one of \`dimension\` and \`scale\` is sent, and with rule_violation on \`name\` (blank, or over 80 characters trimmed), \`description\` (over 500 characters trimmed), \`scale.max\` (\`not_above_min\`) or \`scale.lowLabel\`/\`scale.highLabel\` (over 40 characters trimmed), and with rule_violation \`${TOO_MANY}\` on \`id\` when the user already has ${MAX_CUSTOM_MEASUREMENTS} custom measurements.`,
  input,
  output: customMeasurementOutput,
  async handler(ctx, raw) {
    const text = normalizeMeasurementText(raw);
    // The input is refined to hold exactly one of the two.
    const sent: Sent = raw.scale
      ? { id: raw.id, ...text, scale: normalizeScale(raw.scale) }
      : { id: raw.id, ...text, dimension: definedDimension(raw.dimension) };
    const existing = await findMeasurement(ctx, sent.id);
    if (existing) return replayed(ctx, existing, sent);

    assertNoViolations([...measurementTextViolations(raw), ...scaleFieldViolations(raw.scale)]);
    const [owned] = await ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(measurement)
      .where(eq(measurement.ownerId, ctx.userId));
    if ((owned?.count ?? 0) >= MAX_CUSTOM_MEASUREMENTS) throw tooMany("custom measurements");
    const now = ctx.clock.now();
    const [inserted] = await ctx.db
      .insert(measurement)
      .values({ id: sent.id, ownerId: ctx.userId, ...text, createdAt: now, updatedAt: now })
      .onConflictDoNothing()
      .returning();
    if (!inserted) {
      // A concurrent call with the same id stored it first.
      const raced = await findMeasurement(ctx, sent.id);
      if (!raced)
        throw new Error(`Measurement ${sent.id} conflicted on insert but cannot be found`);
      return replayed(ctx, raced, sent);
    }
    const [definition] = await ctx.db
      .insert(measurementDefinition)
      .values({
        id: ctx.ids.next(),
        measurementId: sent.id,
        ...definitionValues(sent),
        current: true,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    if (!definition) throw new Error(`Measurement ${sent.id}'s definition was not stored`);
    const created = describeCustomMeasurement(
      customMeasurementFrom(inserted, definition),
      NO_READINGS,
    );
    return outcome(CreateOutcome.Created, created);
  },
});

async function findMeasurement(ctx: CapabilityContext<"user">, id: string) {
  const [row] = await ctx.db.select().from(measurement).where(eq(measurement.id, id));
  return row;
}

/** A retry of the same create replays it, unless the measurement was edited since (`replayOrConflict`). */
async function replayed(ctx: CapabilityContext<"user">, row: MeasurementRow, sent: Sent) {
  const [own] = row.ownerId === ctx.userId ? await ownMeasurements(ctx, [row.id]) : [];
  const sameAssessment = own?.scale
    ? sent.scale !== undefined &&
      own.scale.min === sent.scale.min &&
      own.scale.max === sent.scale.max &&
      own.scale.lowLabel === sent.scale.lowLabel &&
      own.scale.highLabel === sent.scale.highLabel
    : own?.quantity.dimension === sent.dimension;
  return replayOrConflict(
    ctx,
    { ownerId: row.ownerId, what: "measurement" },
    () =>
      own !== undefined &&
      own.name === sent.name &&
      own.description === sent.description &&
      sameAssessment,
    async () => {
      if (own === undefined) throw new Error(`Measurement ${row.id} has no current definition`);
      return describeCustomMeasurement(own, await presenceOf(ctx, row.id));
    },
  );
}

function definedDimension(dimension: CustomDimension | undefined): CustomDimension {
  if (dimension === undefined) throw new Error("createMeasurement input has no definition");
  return dimension;
}
