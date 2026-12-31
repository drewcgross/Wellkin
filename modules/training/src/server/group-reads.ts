import type { CapabilityContext } from "@wellkin/core/server";
import { and, inArray, isNull } from "drizzle-orm";
import { visibleRoutinesOf } from "../routine/group-visibility.ts";
import type { RoutineSummary } from "./routine-output.ts";
import { summariesOf } from "./routine-reads.ts";
import { routine, type RoutineGroupRow } from "./schema.ts";

// How Training's reads see Wellkin's groups of routines and the routines in them.

/** A group with its routines as they are now, in its order, retired ones included. */
export interface GroupWithRoutines {
  row: RoutineGroupRow;
  routines: RoutineSummary[];
}

/** `rows` with their routines. One deleted outside the application is in no group. */
export async function withRoutines(
  ctx: CapabilityContext,
  rows: readonly RoutineGroupRow[],
): Promise<GroupWithRoutines[]> {
  const ids = [...new Set(rows.flatMap(({ routineIds }) => routineIds))];
  const held =
    ids.length === 0
      ? []
      : await ctx.db
          .select()
          .from(routine)
          .where(and(inArray(routine.id, ids), isNull(routine.ownerId), isNull(routine.deletedAt)));
  const summaries = new Map((await summariesOf(ctx, held)).map((each) => [each.id, each]));
  return rows.map((row) => ({
    row,
    routines: row.routineIds.flatMap((id) => summaries.get(id) ?? []),
  }));
}

/** The routines users see in the group, or null when they don't see it. `without` counts as retired. */
export const seenIn = (
  { row, routines }: GroupWithRoutines,
  without?: string,
): RoutineSummary[] | null =>
  visibleRoutinesOf(
    { isRetired: row.retiredAt !== null },
    routines.map((summary) => ({
      summary,
      ready: summary.ready,
      isRetired: summary.retiredAt !== null || summary.id === without,
    })),
  )?.map(({ summary }) => summary) ?? null;
