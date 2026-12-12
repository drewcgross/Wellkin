import { plainDateIn } from "@wellkin/core";
import type { Transaction } from "@wellkin/core/server";
import { and, eq } from "drizzle-orm";
import type { GoalOutput } from "../server/goal.ts";
import { deadlinePassed, goalFrom, progressFrom } from "../server/goal-facts.ts";
import type { Point } from "../server/metric-reads.ts";
import { goal as goalTable } from "../server/schema.ts";
import {
  assertOneActivePerMetric,
  goalVersionsOf,
  type SeedGoal,
  type SeedGoalVersion,
  type SeedMetric,
} from "./seed-goal.ts";

/** What seeded goals are checked against: the seed's "now", the user's calendar and metrics. */
export interface SeedGoalContext {
  /** No goal may be set or changed after it. */
  now: Date;
  /** The user's timezone, which sets "today" for deadlines. */
  timeZone: string;
  /** The metrics the registered modules offer; a goal on any other is refused. */
  metrics: readonly SeedMetric[];
}

function versionedGoals(goals: readonly SeedGoal[], context: SeedGoalContext) {
  const byId = new Map(context.metrics.map((metric) => [metric.id, metric]));
  assertOneActivePerMetric(goals);
  return goals.map((seeded) => {
    const metric = byId.get(seeded.metricId);
    if (!metric) throw new Error(`Seed goal ${seeded.id} is on an unknown metric`);
    return { seeded, versions: goalVersionsOf(seeded, metric, context.now, context.timeZone) };
  });
}

const rowOf = (userId: string, seeded: SeedGoal, version: SeedGoalVersion) => ({
  id: seeded.id,
  userId,
  ...version,
});

/**
 * Writes `goals` for `userId` straight to the module's table, in the dev seed's transaction
 * (which carries the seed principal for history): each is inserted as set, then every edit and
 * the close are applied as their own updates, so history holds one entry per change. Throws, so
 * the seed rolls back, if any version breaks a rule or is changed after the context's `now`.
 */
export async function writeSeedGoals(
  tx: Transaction,
  userId: string,
  goals: readonly SeedGoal[],
  context: SeedGoalContext,
): Promise<void> {
  // Every version in the order it was made, so a metric's next goal is set only after the last
  // one closed, as the one-active-goal-per-metric index requires.
  const changes = versionedGoals(goals, context)
    .flatMap(({ seeded, versions }) => versions.map((version) => ({ seeded, version })))
    .toSorted((a, b) => a.version.updatedAt.getTime() - b.version.updatedAt.getTime());
  // One statement per change: history must record each version, and a persona has only a
  // handful of goals.
  for (const { seeded, version } of changes) {
    const row = rowOf(userId, seeded, version);
    if (version.version === 1) {
      await tx.insert(goalTable).values(row);
    } else {
      await tx
        .update(goalTable)
        .set(row)
        .where(and(eq(goalTable.id, seeded.id), eq(goalTable.version, version.version - 1)));
    }
  }
}

/**
 * `goals` as `getGoal`/`listGoals` return them: their latest versions with the facts derived from
 * `values` (each metric's points, oldest first; none when absent). For MSW fixtures, so stories
 * show what the seeded personas do.
 */
export function seedGoalOutputs(
  goals: readonly SeedGoal[],
  context: SeedGoalContext & { values?: Readonly<Record<string, readonly Point[]>> },
): GoalOutput[] {
  const today = plainDateIn(context.now, context.timeZone);
  return versionedGoals(goals, context).map(({ seeded, versions }) => {
    const row = rowOf("", seeded, versions.at(-1)!);
    const start = row.createdAt.getTime();
    const end = row.closedAt?.getTime() ?? Number.POSITIVE_INFINITY;
    // The same windows `getGoal` reads: from the start (inclusive) to closing (exclusive).
    const upToEnd = (context.values?.[row.metricId] ?? []).filter(
      ({ takenAt }) => Date.parse(takenAt) < end,
    );
    const since = upToEnd.filter(({ takenAt }) => Date.parse(takenAt) >= start);
    return {
      ...goalFrom(row),
      deadlinePassed: deadlinePassed(row, today, context.timeZone),
      progress: progressFrom(row, since, upToEnd.at(-1) ?? null),
    };
  });
}
