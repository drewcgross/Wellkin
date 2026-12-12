import {
  CapabilityError,
  convertQuantity,
  dimensionOf,
  ErrorCode,
  normalizeNote,
} from "@wellkin/core";
import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
} from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { readingFrom, readingOutput, type ReadingRow } from "./reading.ts";
import { readingViolations } from "./rules.ts";
import { reading } from "./schema.ts";

/** `modules.biometrics.logReading`, over the catalogue as configured for this deployment. */
export function logReading(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((definition) => [definition.id, definition]));
  const measureIds = measures.map(({ id }) => id);

  const input = z
    .strictObject({
      id: z.uuidv7().meta({
        description:
          "A UUIDv7 the caller makes for the new reading. Retrying with the same id and input is safe: it stores the reading once.",
      }),
      measure: z.enum(measureIds).meta({ description: "The measure id, e.g. `weight`." }),
      value: z.strictObject({ value: z.number(), unit: z.string() }).meta({
        description:
          "In any unit of the measure's dimension; stored converted to its canonical unit.",
      }),
      takenAt: z.iso.datetime().meta({ description: "ISO UTC instant the reading was taken at." }),
      note: z
        .string()
        .nullable()
        .optional()
        .meta({ description: "Up to 500 characters; trimmed." }),
    })
    .superRefine(({ measure, value }, issues) => {
      const definition = byId.get(measure);
      if (definition && dimensionOf(value.unit) !== definition.dimension) {
        issues.addIssue({
          code: "custom",
          path: ["value", "unit"],
          message: `Not a unit of ${definition.dimension}`,
        });
      }
    });

  return defineCapability({
    id: "modules.biometrics.logReading",
    kind: "command",
    description:
      "Record a reading of one of the user's measures: a value in any unit of the measure's dimension, the instant it was taken and an optional note. Idempotent on the caller-made id: a retry with the same input returns the stored reading (outcome `replayed`), different input under the same id fails with conflict. Fails with rule_violation, naming each field, when the value is outside the measure's plausible range, the time is more than 5 minutes in the future, or the trimmed note is longer than 500 characters.",
    input,
    output: readingOutput,
    async handler(ctx, { id, measure, value, takenAt, note }) {
      const definition = byId.get(measure);
      if (!definition)
        throw new Error(`Measure ${measure} passed validation but is not configured`);
      const candidate = {
        userId: ctx.userId,
        measureId: measure,
        enteredValue: value.value,
        enteredUnit: value.unit,
        takenAt: new Date(takenAt),
        note: normalizeNote(note),
      };

      const existing = await findReading(ctx, id);
      if (existing) return replayOrConflict(existing, candidate, definition.canonicalUnit);

      const canonical = convertQuantity(value, definition.canonicalUnit).value;
      const violations = readingViolations(
        { value: canonical, takenAt: candidate.takenAt, note: candidate.note },
        definition.limits,
        ctx.clock.now(),
      );
      if (violations.length > 0) {
        throw new CapabilityError(ErrorCode.RuleViolation, "The reading breaks a rule", {
          violations,
        });
      }

      const now = ctx.clock.now();
      const [inserted] = await ctx.db
        .insert(reading)
        .values({ id, ...candidate, value: canonical, createdAt: now, updatedAt: now })
        .onConflictDoNothing()
        .returning();
      if (inserted) {
        return outcome(CreateOutcome.Created, readingFrom(inserted, definition.canonicalUnit));
      }
      // A concurrent call with the same id stored it first.
      const raced = await findReading(ctx, id);
      if (!raced) throw new Error(`Reading ${id} conflicted on insert but cannot be found`);
      return replayOrConflict(raced, candidate, definition.canonicalUnit);
    },
  });
}

async function findReading(ctx: CapabilityContext<"user">, id: string) {
  const [row] = await ctx.db.select().from(reading).where(eq(reading.id, id));
  return row;
}

type Candidate = Pick<
  ReadingRow,
  "userId" | "measureId" | "enteredValue" | "enteredUnit" | "takenAt" | "note"
>;

/** A retry of the same create replays it; anything else under that id is a conflict. */
function replayOrConflict(row: ReadingRow, candidate: Candidate, canonicalUnit: string) {
  const same =
    row.deletedAt === null &&
    row.userId === candidate.userId &&
    row.measureId === candidate.measureId &&
    row.enteredValue === candidate.enteredValue &&
    row.enteredUnit === candidate.enteredUnit &&
    row.takenAt.getTime() === candidate.takenAt.getTime() &&
    row.note === candidate.note;
  if (!same) {
    throw new CapabilityError(ErrorCode.Conflict, "A different reading already has this id");
  }
  return outcome(CreateOutcome.Replayed, readingFrom(row, canonicalUnit));
}
