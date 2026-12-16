import { CapabilityError, ErrorCode, normalizeNote, userText } from "@wellkin/core";
import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
} from "@wellkin/core/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasurement } from "../catalogue.ts";
import { currentDefinitions } from "./definitions.ts";
import { noSuchMeasurement, usableMeasurements } from "./measurements.ts";
import type { RecordingRow } from "./reading.ts";
import { recordingFrom, recordingOutput } from "./recording.ts";
import { type CheckedReading, checkReadings, type ReadingInput } from "./reading-candidates.ts";
import { replayOrConflict } from "./replay.ts";
import { recordableViolations } from "./rules.ts";
import { reading, recording } from "./schema.ts";

/** At most this many readings in one recording. */
const MAX_READINGS = 100;

/** `modules.biometrics.recordReadings`, over the catalogue as configured for this deployment. */
export function recordReadings(measurements: readonly ConfiguredMeasurement[]) {
  const readingInput = z.strictObject({
    id: z.uuidv7().meta({ description: "A UUIDv7 the client makes for the new reading." }),
    measurement: z.string().meta({
      description: "The measurement id: a standard one (e.g. `weight`) or one of the user's own.",
    }),
    value: z.strictObject({ value: z.number(), unit: z.string() }).meta({
      description:
        "In any unit of the measurement's dimension, stored converted to its canonical unit; for a measurement rated on a scale, a whole number in the scale's unit, `scale:<min>-<max>`.",
    }),
  });

  const input = z
    .strictObject({
      id: z.uuidv7().meta({
        description:
          "A UUIDv7 the client makes for the new recording. Retrying with the same id and input is safe: it stores the recording once.",
      }),
      takenAt: z.iso
        .datetime()
        .meta({ description: "ISO UTC instant the readings were collected at." }),
      note: userText().nullable().optional().meta({
        description:
          "Up to 500 characters; one line; normalized to NFC and trimmed. Control and bidirectional control characters fail with invalid_input.",
      }),
      readings: z.array(readingInput).min(1).max(MAX_READINGS),
    })
    .superRefine(({ readings }, issues) => {
      const seen = { ids: new Set<string>(), measurements: new Set<string>() };
      readings.forEach(({ id, measurement }, index) => {
        if (seen.ids.has(id)) {
          issues.addIssue({
            code: "custom",
            path: ["readings", index, "id"],
            message: "Repeated reading id",
          });
        }
        if (seen.measurements.has(measurement)) {
          issues.addIssue({
            code: "custom",
            path: ["readings", index, "measurement"],
            message: "Measurement already in this recording",
          });
        }
        seen.ids.add(id);
        seen.measurements.add(measurement);
      });
    });

  return defineCapability({
    id: "modules.biometrics.recordReadings",
    kind: "command",
    description:
      "Record one or more readings of the user's measurements together as one recording: the instant they were collected, an optional note, and for each reading a value in any unit of its measurement's dimension. Each value is validated against its measurement's current definition and stored under it. Idempotent on the recording id: a retry with the same input returns the stored recording (outcome `replayed`), different input under the same id fails with conflict, as does a reading id already in use. Fails with rule_violation, naming each field (e.g. `readings.0.value`), when a value is outside its measurement's plausible range or its scale's bounds (`outside_limits`), a scale or count value is not a whole number (`not_whole_number`), the time is more than 5 minutes in the future, or the trimmed note is longer than 500 characters. Fails with invalid_input on `readings.<i>.measurement` for a measurement that does not exist or is another user's.",
    input,
    output: recordingOutput,
    async handler(ctx, { id, takenAt, note, readings }) {
      const notRecordable = recordableViolations(
        readings.map(({ measurement }) => measurement),
        (index) => `readings.${index}.measurement`,
      );
      if (notRecordable.length > 0) {
        throw new CapabilityError(
          ErrorCode.RuleViolation,
          "A derived measurement can't be recorded",
          {
            violations: notRecordable,
          },
        );
      }
      const candidate = {
        userId: ctx.userId,
        takenAt: new Date(takenAt),
        note: normalizeNote(note),
      };
      const existing = await findRecording(ctx, id);
      if (existing) return replayed(ctx, existing, candidate, readings);

      const usable = await usableMeasurements(
        ctx,
        measurements,
        readings.map(({ measurement }) => measurement),
      );
      const unknown = readings.flatMap(({ measurement }, index) =>
        usable.has(measurement) ? [] : [["readings", index, "measurement"]],
      );
      if (unknown.length > 0) throw noSuchMeasurement(unknown);
      const definitions = await currentDefinitions(ctx, [...usable.keys()]);
      const checked = checkReadings(readings, {
        byId: new Map([...usable].map(([measurementId, { rule }]) => [measurementId, rule])),
        definitions,
        recording: candidate,
        now: ctx.clock.now(),
      });
      const now = ctx.clock.now();
      const [inserted] = await ctx.db
        .insert(recording)
        .values({ id, ...candidate, createdAt: now, updatedAt: now })
        .onConflictDoNothing()
        .returning();
      if (!inserted) {
        // A concurrent call with the same id stored it first.
        const raced = await findRecording(ctx, id);
        if (!raced) throw new Error(`Recording ${id} conflicted on insert but cannot be found`);
        return replayed(ctx, raced, candidate, readings);
      }
      const stored = await ctx.db
        .insert(reading)
        .values(
          checked.map((row: CheckedReading) => ({
            ...row,
            userId: ctx.userId,
            recordingId: id,
            createdAt: now,
            updatedAt: now,
          })),
        )
        // A reading id already in use, even by a concurrent call's uncommitted reading (the insert
        // waits for it), is a conflict; throwing rolls the recording back with it.
        .onConflictDoNothing()
        .returning({ id: reading.id });
      if (stored.length < checked.length) {
        throw new CapabilityError(ErrorCode.Conflict, "A reading already has one of these ids");
      }
      return outcome(CreateOutcome.Created, await recordingFrom(ctx, inserted));
    },
  });
}

async function findRecording(ctx: CapabilityContext<"user">, id: string) {
  const [row] = await ctx.db.select().from(recording).where(eq(recording.id, id));
  return row;
}

/**
 * A retry of the same create replays it; anything else under that id is a conflict, including a
 * recording corrected or with readings removed since: what is stored no longer is what was sent.
 */
function replayed(
  ctx: CapabilityContext<"user">,
  row: RecordingRow,
  candidate: Pick<RecordingRow, "takenAt" | "note">,
  readings: readonly ReadingInput[],
) {
  return replayOrConflict(
    ctx,
    { ownerId: row.userId, what: "recording" },
    async () => {
      const stored = await ctx.db
        .select()
        .from(reading)
        .where(eq(reading.recordingId, row.id))
        .orderBy(asc(reading.id));
      const sent = readings.toSorted((a, b) => a.id.localeCompare(b.id));
      return (
        row.deletedAt === null &&
        row.takenAt.getTime() === candidate.takenAt.getTime() &&
        row.note === candidate.note &&
        stored.length === sent.length &&
        stored.every(
          (storedReading, index) =>
            storedReading.deletedAt === null &&
            storedReading.id === sent[index]?.id &&
            storedReading.measurementId === sent[index].measurement &&
            storedReading.enteredValue === sent[index].value.value &&
            storedReading.enteredUnit === sent[index].value.unit,
        )
      );
    },
    () => recordingFrom(ctx, row),
  );
}
