import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability, snapshotAsOf } from "@wellkin/core/server";
import { z } from "zod";
import { RoutineLevel, routineSteps } from "../routine/routine-document.ts";
import { routineOutput } from "./routine-output.ts";
import { describeRoutine, findVisibleRoutine } from "./routine-reads.ts";
import { routine, type RoutineRow } from "./schema.ts";

const timestamp = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

/**
 * A routine's history snapshot (snake_case, as stored). A column added to `routine` later is
 * missing from older snapshots, so it must be optional here, with a default that keeps their
 * meaning; a key added to a step needs its default in `routine-document.ts`.
 */
const snapshot = z
  .object({
    id: z.uuid(),
    owner_id: z.uuid().nullable(),
    name: z.string(),
    description: z.string().nullable(),
    level: z.enum(RoutineLevel).nullable(),
    note: z.string().nullable(),
    steps: routineSteps,
    exercise_ids: z.array(z.uuid()),
    version: z.number().int(),
    created_at: timestamp,
    updated_at: timestamp,
    retired_at: timestamp.nullable(),
    deleted_at: timestamp.nullable(),
  })
  .transform(
    (row): RoutineRow => ({
      id: row.id,
      ownerId: row.owner_id,
      name: row.name,
      description: row.description,
      level: row.level,
      note: row.note,
      steps: row.steps,
      exerciseIds: row.exercise_ids,
      version: row.version,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      retiredAt: row.retired_at,
      deletedAt: row.deleted_at,
    }),
  );

export const getRoutineAsOf = defineCapability({
  id: "modules.training.getRoutineAsOf",
  kind: "query",
  description:
    "Get one routine as it was at a given time, whole: its name, level, description, note and every step, set and target then, as getRoutine returns them, marked by retiredAt if it was retired then. The exercises it names come as they are now; what its targets mean is kept on each step. Fails with not_found if it didn't exist yet at that time, if it is another user's, or if it has since been removed.",
  input: z.strictObject({
    id: z.uuid().meta({ description: "The routine's id." }),
    at: z.iso
      .datetime({ offset: true })
      .meta({ description: "The time to read it as of: an ISO instant." }),
  }),
  output: routineOutput,
  async handler(ctx, { id, at }) {
    // Whether it may be read is decided now, as for an exercise: removed since is removed always.
    await findVisibleRoutine(ctx, id);
    const stored = await snapshotAsOf(ctx.db, routine, id, new Date(at));
    if (stored === null) {
      throw new CapabilityError(ErrorCode.NotFound, "No such routine at that time", { id, at });
    }
    return describeRoutine(ctx, snapshot.parse(stored));
  },
});
