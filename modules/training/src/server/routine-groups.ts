import { defineCapability } from "@wellkin/core/server";
import { and, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { byName } from "../by-name.ts";
import { MAX_ROUTINE_GROUPS } from "../routine/group-input.ts";
import { visibleRoutinesOf } from "../routine/group-visibility.ts";
import { RoutineLevel } from "../routine/routine-document.ts";
import { type RoutineSummary, routineSummaryOutput } from "./routine-output.ts";
import { summariesOf } from "./routine-reads.ts";
import { routine, routineGroup } from "./schema.ts";

// How users read Wellkin's groups of routines. Only administrators change them.

export const routineGroupOutput = z.object({
  id: z.uuid(),
  name: z.string(),
  level: z.enum(RoutineLevel).nullable().meta({
    description:
      "The experience level its author chose, not its routines'; null when not specified.",
  }),
  description: z.string().nullable(),
  routines: z.array(routineSummaryOutput).meta({
    description: "Its routines in its order, two or more, as listRoutines lists them.",
  }),
});

export const listRoutineGroups = defineCapability({
  id: "modules.training.listRoutineGroups",
  kind: "query",
  description: `List Wellkin's groups of routines, by name: routines planned to be used together, each group in its own order, which is not a schedule. A group is listed while it isn't retired and has at least two routines that aren't retired, all of them ready to use; a retired routine is left out of its groups until it is restored. A routine can be in several groups. Users can't make or change a group, and their copies of a routine are in none. Unpaged: there are at most ${MAX_ROUTINE_GROUPS}.`,
  input: z.strictObject({}),
  output: z.object({ items: z.array(routineGroupOutput) }),
  async handler(ctx) {
    const groups = await ctx.db
      .select()
      .from(routineGroup)
      .where(and(isNull(routineGroup.ownerId), isNull(routineGroup.retiredAt)));
    const ids = [...new Set(groups.flatMap(({ routineIds }) => routineIds))];
    const rows =
      ids.length === 0
        ? []
        : await ctx.db
            .select()
            .from(routine)
            .where(
              and(inArray(routine.id, ids), isNull(routine.ownerId), isNull(routine.deletedAt)),
            );
    const summaries = new Map(
      (await summariesOf(ctx, rows)).map((summary) => [
        summary.id,
        { summary, ready: summary.ready, isRetired: summary.retiredAt !== null },
      ]),
    );
    return {
      items: groups
        .flatMap(({ id, name, level, description, routineIds, retiredAt }) => {
          const seen = visibleRoutinesOf(
            { isRetired: retiredAt !== null },
            // One deleted outside the application is in no group.
            routineIds.flatMap((routineId) => summaries.get(routineId) ?? []),
          );
          const routines: RoutineSummary[] | undefined = seen?.map(({ summary }) => summary);
          return routines ? [{ id, name, level, description, routines }] : [];
        })
        .toSorted(byName),
    };
  },
});
