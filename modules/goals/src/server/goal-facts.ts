import { plainDateIn } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { meetsTarget } from "../goal-terms.ts";
import type { GoalOutput, GoalRow, Progress } from "./goal.ts";
import { listMetrics, type Metric, type Point, readValues, userTimeZone } from "./metric-reads.ts";

// A goal's derived facts (spec #21 "Lifecycle", "Progress"): met, first met, remaining and
// deadline passed are computed on every read from the metric's values, never stored. Descriptive
// only: no percentages and no projections.

/** The goals as capabilities return them, each with its derived facts. */
export async function goalsWithFacts(
  ctx: CapabilityContext<"user">,
  rows: readonly GoalRow[],
): Promise<GoalOutput[]> {
  if (rows.length === 0) return [];
  const [metrics, timeZone] = await Promise.all([listMetrics(ctx), userTimeZone(ctx)]);
  const today = plainDateIn(ctx.clock.now(), timeZone);
  const goals: GoalOutput[] = [];
  // One read per goal, sequential because nested reads share the transaction. Values come only
  // through each metric's own capability (ADR 0001), and a page of goals is capped.
  for (const row of rows) {
    goals.push({
      ...goalFrom(row),
      deadlinePassed: deadlinePassed(row, today, timeZone),
      progress: await progressOf(ctx, row, metrics.get(row.metricId)),
    });
  }
  return goals;
}

export async function goalWithFacts(ctx: CapabilityContext<"user">, row: GoalRow) {
  const [goal] = await goalsWithFacts(ctx, [row]);
  if (!goal) throw new Error(`Goal ${row.id} lost its facts`);
  return goal;
}

/** Whether the deadline is before `today` (before the closing day, once closed). */
export function deadlinePassed(
  row: Pick<GoalRow, "deadline" | "closedAt">,
  today: string,
  timeZone: string,
): boolean {
  const asOfDay = row.closedAt ? plainDateIn(row.closedAt, timeZone) : today;
  return row.deadline !== null && row.deadline < asOfDay;
}

export function goalFrom(row: GoalRow): Omit<GoalOutput, "deadlinePassed" | "progress"> {
  return {
    id: row.id,
    metricId: row.metricId,
    kind: row.kind,
    direction: row.direction,
    target: { value: row.target, unit: row.targetUnit },
    deadline: row.deadline,
    state: row.state,
    closingNote: row.closingNote,
    closedAt: row.closedAt?.toISOString() ?? null,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const UNAVAILABLE: Progress = { available: false };

/**
 * Progress from the values taken since the goal started (up to closing, once closed). The
 * current value is the latest of them, or the latest before the start when none were taken yet.
 */
async function progressOf(
  ctx: CapabilityContext<"user">,
  row: GoalRow,
  metric: Metric | undefined,
): Promise<Progress> {
  // A canonical unit never changes: a different one means the metric is not the goal's.
  if (!metric || metric.canonicalUnit !== row.targetUnit) return UNAVAILABLE;
  const to = row.closedAt ? { to: row.closedAt.toISOString() } : {};
  const since = await readValues(ctx, metric, { from: row.createdAt.toISOString(), ...to });
  if (since === null) return UNAVAILABLE;
  let current = since.at(-1) ?? null;
  if (current === null) {
    const before = await readValues(ctx, metric, { ...to, last: 1 });
    if (before === null) return UNAVAILABLE;
    current = before[0] ?? null;
  }
  return progressFrom(row, since, current);
}

/**
 * Progress from `since`, the values taken since the goal started (up to closing), oldest first,
 * and `current`, the latest of them or else the latest before the start.
 */
export function progressFrom(
  row: Pick<GoalRow, "direction" | "target" | "targetUnit">,
  since: readonly Point[],
  current: Point | null,
): Progress {
  const meets = (value: number) => meetsTarget(row.direction, row.target, value);
  const met = current !== null && meets(current.value.value);
  return {
    available: true,
    current,
    remaining:
      current === null || met
        ? null
        : { value: Math.abs(row.target - current.value.value), unit: row.targetUnit },
    met,
    firstMetAt: since.find(({ value }) => meets(value.value))?.takenAt ?? null,
  };
}
