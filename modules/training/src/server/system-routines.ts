import {
  assertVersion,
  CreateOutcome,
  defineCapability,
  expectedVersionField,
  outcome,
} from "@wellkin/core/server";
import { and, arrayContains, isNull } from "drizzle-orm";
import { z } from "zod";
import { byName } from "../by-name.ts";
import { meaningChanges } from "../routine/changed-meaning.ts";
import { exercisesIn } from "../routine/routine-document.ts";
import { holdsRoutine, routineFields } from "../routine/routine-input.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";
import { meaningOf } from "./exercise-reads.ts";
import { findSystemExercise } from "./exercise-writes.ts";
import { setRetired } from "./retire-routine.ts";
import { routineOutput, routineSummaryOutput } from "./routine-output.ts";
import { describeRoutine, summariesOf } from "./routine-reads.ts";
import {
  assertRoomForRoutine,
  findSystemRoutine,
  insertRoutine,
  MAX_SYSTEM_ROUTINES,
  replaceRoutine,
  routineOfEarlierTry,
  routineToStore,
} from "./routine-writes.ts";
import { routine } from "./schema.ts";

// How administrators maintain Wellkin's system routines (ADR 0012): global, administrators only,
// and never reaching a user's private routines, nor saying that there are any.

export const listSystemRoutines = defineCapability({
  id: "modules.training.listSystemRoutines",
  kind: "query",
  ...ADMINISTRATOR_ONLY,
  description: `List Wellkin's system routines as listRoutines orders them, never a user's private ones. Those not ready to use, which users don't find, are listed too, marked by ready. Retired ones only with includeRetired, marked by retiredAt. Unpaged: there are at most ${MAX_SYSTEM_ROUTINES} system routines. Administrators only.`,
  input: z.strictObject({
    includeRetired: z.boolean().optional().meta({
      description: "Also list retired system routines, to find one to restore.",
    }),
  }),
  output: z.object({ items: z.array(routineSummaryOutput) }),
  async handler(ctx, { includeRetired = false }) {
    const rows = await ctx.db
      .select()
      .from(routine)
      .where(
        and(
          isNull(routine.ownerId),
          isNull(routine.deletedAt),
          includeRetired ? undefined : isNull(routine.retiredAt),
        ),
      );
    return { items: await summariesOf(ctx, rows) };
  },
});

const SYSTEM_RULE =
  "A system routine uses system exercises only: a private one, the administrator's own included, fails with rule_violation `unknown` on `<step id>.exerciseId`.";

export const createSystemRoutine = defineCapability({
  id: "modules.training.createSystemRoutine",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description: `Create a system routine, which every user finds as a Wellkin routine once it is ready to use. Its input is a whole routine, as createRoutine's, and it is saved whether or not it is ready. ${SYSTEM_RULE} Idempotent on its id: a retry with the same input returns the stored routine (outcome \`replayed\`); different input under the same id fails with conflict, and an id a private routine has fails with not_found. Fails with conflict and rule_violation as createRoutine does, \`too_many\` on \`id\` when there are already ${MAX_SYSTEM_ROUTINES} system routines, retired ones included. Administrators only.`,
  input: z.strictObject({
    id: z.uuidv7().meta({
      description:
        "A UUIDv7 the client makes for the new routine. Retrying with the same id and input is safe.",
    }),
    ...routineFields,
  }),
  output: routineOutput,
  async handler(ctx, { id, ...sent }) {
    const existing = await routineOfEarlierTry(ctx, id, null, (row) => holdsRoutine(row, sent));
    if (existing) return outcome(CreateOutcome.Replayed, await describeRoutine(ctx, existing));

    const definition = await routineToStore(ctx, null, sent, null);
    await assertRoomForRoutine(ctx, null);
    const inserted = await insertRoutine(ctx, id, null, definition);
    return outcome(CreateOutcome.Created, await describeRoutine(ctx, inserted));
  },
});

const systemRoutineId = z.uuid().meta({ description: "The system routine's id." });

export const editSystemRoutine = defineCapability({
  id: "modules.training.editSystemRoutine",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description: `Replace a system routine, retired or not, as editRoutine does for a private one: every field and every step is sent as it should be. Every user sees the change at once; users' copies of it never change. One it leaves not ready to use is saved, and users no longer find it, though a favourite or its address still opens it. ${SYSTEM_RULE} Fails with conflict if expectedVersion is not the routine's current version, with not_found if there is no such system routine (a private one can't be edited here), and with conflict and rule_violation as createRoutine does. Administrators only.`,
  input: z.strictObject({
    id: systemRoutineId,
    ...routineFields,
    expectedVersion: expectedVersionField("routine"),
  }),
  output: routineOutput,
  async handler(ctx, { id, expectedVersion, ...sent }) {
    const stored = await findSystemRoutine(ctx, id);
    assertVersion("routine", stored, expectedVersion);
    const definition = await routineToStore(ctx, null, sent, stored);
    return describeRoutine(ctx, await replaceRoutine(ctx, stored, definition));
  },
});

const retirementInput = z.strictObject({
  id: systemRoutineId,
  expectedVersion: expectedVersionField("routine"),
});

export const retireSystemRoutine = defineCapability({
  id: "modules.training.retireSystemRoutine",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Retire a system routine: users no longer find it, but it stays readable by id, marked retired, and stays among the favourites of those who have it there. listSystemRoutines with includeRetired lists it; restore it with restoreSystemRoutine. Routines are never deleted. Retiring a retired routine changes nothing. Fails with conflict if expectedVersion is not the routine's current version, and with not_found if there is no such system routine. Administrators only.",
  input: retirementInput,
  output: routineOutput,
  handler: async (ctx, { id, expectedVersion }) =>
    setRetired(ctx, await findSystemRoutine(ctx, id), expectedVersion, true),
});

export const restoreSystemRoutine = defineCapability({
  id: "modules.training.restoreSystemRoutine",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Restore a retired system routine, as it was: every user finds it again if it is ready to use. Restoring one that isn't retired changes nothing. Fails with conflict if expectedVersion is not the routine's current version, and with not_found if there is no such system routine. Administrators only.",
  input: retirementInput,
  output: routineOutput,
  handler: async (ctx, { id, expectedVersion }) =>
    setRetired(ctx, await findSystemRoutine(ctx, id), expectedVersion, false),
});

export const listRoutinesUsingExercise = defineCapability({
  id: "modules.training.listRoutinesUsingExercise",
  kind: "query",
  ...ADMINISTRATOR_ONLY,
  description: `List the active system routines that use a system exercise, by name, to review them when it changes or is retired: neither changes a routine. Retired ones are left out, and private ones are neither listed nor counted. Unpaged: there are at most ${MAX_SYSTEM_ROUTINES} system routines. Fails with not_found if there is no such system exercise. Administrators only.`,
  input: z.strictObject({
    id: z.uuid().meta({ description: "The system exercise's id." }),
  }),
  output: z.object({
    items: z.array(
      z.object({
        id: z.uuid(),
        name: z.string(),
        hasOlderMeaning: z.boolean().meta({
          description:
            "Whether a step still has what the exercise recorded before it changed. It keeps that until its author updates it.",
        }),
      }),
    ),
  }),
  async handler(ctx, { id }) {
    const current = meaningOf(await findSystemExercise(ctx, id));
    const rows = await ctx.db
      .select({ id: routine.id, name: routine.name, steps: routine.steps })
      .from(routine)
      .where(
        and(
          isNull(routine.ownerId),
          isNull(routine.deletedAt),
          isNull(routine.retiredAt),
          arrayContains(routine.exerciseIds, [id]),
        ),
      );
    return {
      items: rows
        .map(({ steps, ...row }) => ({
          ...row,
          hasOlderMeaning: exercisesIn(steps).some(
            ({ exerciseId, meaning }) =>
              exerciseId === id && meaningChanges(meaning, current) !== null,
          ),
        }))
        .toSorted(byName),
    };
  },
});
