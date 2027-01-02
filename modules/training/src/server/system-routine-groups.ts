import {
  CreateOutcome,
  defineCapability,
  expectedVersionField,
  outcome,
} from "@wellkin/core/server";
import { and, arrayContains, isNull } from "drizzle-orm";
import { z } from "zod";
import { byName } from "../by-name.ts";
import { groupFields, MAX_ROUTINE_GROUPS } from "../routine/group-input.ts";
import { FEWEST_SEEN } from "../routine/group-visibility.ts";
import { RoutineLevel } from "../routine/routine-document.ts";
import { NAME_TAKEN } from "../vocabulary/administered-vocabularies.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";
import { type GroupWithRoutines, seenIn, withRoutines } from "./group-reads.ts";
import {
  findSystemGroup,
  groupOfEarlierTry,
  groupToStore,
  insertGroup,
  replaceGroup,
  setGroupRetired,
} from "./group-writes.ts";
import { routineSummaryOutput } from "./routine-output.ts";
import { findSystemRoutine } from "./routine-writes.ts";
import { routineGroup, type RoutineGroupRow } from "./schema.ts";

// How administrators maintain Wellkin's groups of routines (ADR 0012). Users read them through
// `routine-groups.ts`; saving, retiring or restoring a group never changes a routine.

export const systemRoutineGroupOutput = z.object({
  id: z.uuid(),
  name: z.string(),
  level: z.enum(RoutineLevel).nullable().meta({
    description:
      "The experience level its author chose, not its routines'; null when not specified.",
  }),
  description: z.string().nullable(),
  routines: z.array(routineSummaryOutput).meta({
    description: "All its routines in its order, retired and not ready ones included.",
  }),
  visible: z.boolean().meta({
    description: `Whether users see it now: it isn't retired and has at least ${FEWEST_SEEN} routines that aren't, all ready to use. Worked out on each read.`,
  }),
  retiredAt: z.iso.datetime().nullable(),
  version: z.number().int().positive(),
});
export type SystemRoutineGroup = z.infer<typeof systemRoutineGroupOutput>;

const describeGroup = (group: GroupWithRoutines): SystemRoutineGroup => ({
  id: group.row.id,
  name: group.row.name,
  level: group.row.level,
  description: group.row.description,
  routines: group.routines,
  visible: seenIn(group) !== null,
  retiredAt: group.row.retiredAt?.toISOString() ?? null,
  version: group.row.version,
});

type Context = Parameters<typeof withRoutines>[0];
const describeRows = async (ctx: Context, rows: readonly RoutineGroupRow[]) =>
  (await withRoutines(ctx, rows)).map(describeGroup);
async function describeRow(ctx: Context, row: RoutineGroupRow): Promise<SystemRoutineGroup> {
  const [group] = await describeRows(ctx, [row]);
  if (!group) throw new Error("A stored group has no description");
  return group;
}

export const listSystemRoutineGroups = defineCapability({
  id: "modules.training.listSystemRoutineGroups",
  kind: "query",
  ...ADMINISTRATOR_ONLY,
  description: `List all of Wellkin's groups of routines by name, retired ones and those users don't see included, each with all its routines. Unpaged: there are at most ${MAX_ROUTINE_GROUPS}. Administrators only.`,
  input: z.strictObject({}),
  output: z.object({ items: z.array(systemRoutineGroupOutput) }),
  async handler(ctx) {
    const rows = await ctx.db.select().from(routineGroup).where(isNull(routineGroup.ownerId));
    return { items: (await describeRows(ctx, rows)).toSorted(byName) };
  },
});

const groupId = z.uuid().meta({ description: "The routine group's id." });

export const getSystemRoutineGroup = defineCapability({
  id: "modules.training.getSystemRoutineGroup",
  kind: "query",
  ...ADMINISTRATOR_ONLY,
  description:
    "Read one of Wellkin's groups of routines as listSystemRoutineGroups lists it, retired or not. Fails with not_found if there is no such group. Administrators only.",
  input: z.strictObject({ id: groupId }),
  output: systemRoutineGroupOutput,
  handler: async (ctx, { id }) => describeRow(ctx, await findSystemGroup(ctx, id)),
});

const GROUP_RULES = `Fails with rule_violation \`required\` on \`name\` without one, \`${NAME_TAKEN}\` on \`name\` when another group has it, ignoring case, retired groups included, and on \`routines.<id>\` \`unknown\` for a routine that isn't a system routine or \`retired\` for a retired one the group didn't already hold. One that isn't ready to use may be in it, and hides the group from users.`;

export const createRoutineGroup = defineCapability({
  id: "modules.training.createRoutineGroup",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description: `Create a group of system routines to be used together, in order. Users see it once it has at least ${FEWEST_SEEN} routines that aren't retired, all ready to use; one with fewer is saved, hidden. Idempotent on its id: a retry with the same input returns the stored group (outcome \`replayed\`), and different input under the same id fails with conflict. ${GROUP_RULES} Also \`too_many\` on \`id\` when there are already ${MAX_ROUTINE_GROUPS} groups, retired ones included. Administrators only.`,
  input: z.strictObject({
    id: z.uuidv7().meta({
      description:
        "A UUIDv7 the client makes for the new group. Retrying with the same id and input is safe.",
    }),
    ...groupFields,
  }),
  output: systemRoutineGroupOutput,
  async handler(ctx, { id, ...sent }) {
    const existing = await groupOfEarlierTry(ctx, id, sent);
    if (existing) return outcome(CreateOutcome.Replayed, await describeRow(ctx, existing));
    const inserted = await insertGroup(ctx, id, await groupToStore(ctx, sent, null));
    return outcome(CreateOutcome.Created, await describeRow(ctx, inserted));
  },
});

const change = { id: groupId, expectedVersion: expectedVersionField("routine group") };

export const editRoutineGroup = defineCapability({
  id: "modules.training.editRoutineGroup",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description: `Replace a group of routines, retired or not: every field and its whole list of routines are sent as they should be. Users see the change at once, and the routines themselves don't change. ${GROUP_RULES} Fails with conflict if expectedVersion is not the group's current version, and with not_found if there is no such group. Administrators only.`,
  input: z.strictObject({ ...change, ...groupFields }),
  output: systemRoutineGroupOutput,
  handler: async (ctx, { id, expectedVersion, ...sent }) =>
    describeRow(
      ctx,
      await replaceGroup(ctx, await findSystemGroup(ctx, id), expectedVersion, sent),
    ),
});

export const retireRoutineGroup = defineCapability({
  id: "modules.training.retireRoutineGroup",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Retire a group of routines: users no longer see it, its routines are left alone, and it keeps its name and content to be restored with restoreRoutineGroup. Groups are never deleted. Retiring a retired group changes nothing. Fails with conflict if expectedVersion is not the group's current version, and with not_found if there is no such group. Administrators only.",
  input: z.strictObject(change),
  output: systemRoutineGroupOutput,
  handler: async (ctx, { id, expectedVersion }) =>
    describeRow(
      ctx,
      await setGroupRetired(ctx, await findSystemGroup(ctx, id), expectedVersion, true),
    ),
});

export const restoreRoutineGroup = defineCapability({
  id: "modules.training.restoreRoutineGroup",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Restore a retired group of routines, as it was: users see it again if its routines allow it. Restoring one that isn't retired changes nothing. Fails with conflict if expectedVersion is not the group's current version, and with not_found if there is no such group. Administrators only.",
  input: z.strictObject(change),
  output: systemRoutineGroupOutput,
  handler: async (ctx, { id, expectedVersion }) =>
    describeRow(
      ctx,
      await setGroupRetired(ctx, await findSystemGroup(ctx, id), expectedVersion, false),
    ),
});

export const listGroupsUsingRoutine = defineCapability({
  id: "modules.training.listGroupsUsingRoutine",
  kind: "query",
  ...ADMINISTRATOR_ONLY,
  description: `List the groups a system routine is in, by name, to review them before it is retired or stops being ready to use. Retired groups are left out. Making it not ready would hide every visible one. Unpaged: there are at most ${MAX_ROUTINE_GROUPS} groups. Fails with not_found if there is no such system routine. Administrators only.`,
  input: z.strictObject({
    id: z.uuid().meta({ description: "The system routine's id." }),
  }),
  output: z.object({
    items: z.array(
      z.object({
        id: z.uuid(),
        name: z.string(),
        visible: z.boolean().meta({ description: "Whether users see the group now." }),
        hiddenIfRetired: z.boolean().meta({
          description: `Whether retiring the routine would hide the group from users who see it now, by leaving it fewer than ${FEWEST_SEEN}.`,
        }),
      }),
    ),
  }),
  async handler(ctx, { id }) {
    await findSystemRoutine(ctx, id);
    const rows = await ctx.db
      .select()
      .from(routineGroup)
      .where(
        and(
          isNull(routineGroup.ownerId),
          isNull(routineGroup.retiredAt),
          arrayContains(routineGroup.routineIds, [id]),
        ),
      );
    return {
      items: (await withRoutines(ctx, rows))
        .map((group) => {
          const visible = seenIn(group) !== null;
          return {
            id: group.row.id,
            name: group.row.name,
            visible,
            hiddenIfRetired: visible && seenIn(group, id) === null,
          };
        })
        .toSorted(byName),
    };
  },
});
