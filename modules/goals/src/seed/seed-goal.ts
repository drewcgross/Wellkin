import {
  convertible,
  type Dimension,
  normalizeNote,
  noteFits,
  plainDateIn,
  type Quantity,
} from "@wellkin/core";
import { type Direction, GoalKind, GoalState } from "../goal-terms.ts";
import type { GoalRow } from "../server/goal.ts";
import type { Metric } from "../server/metric-reads.ts";
import { deadlineNotPast, GoalRule, targetViolation } from "../server/rules.ts";
import { inCanonicalUnit } from "../server/target-unit.ts";

/**
 * A metric as its module declares it: what the seed checks goals on it against. A scale metric
 * has no dimension, its unit `scale:<min>-<max>` and its bounds as limits.
 */
export interface SeedMetric {
  id: string;
  dimension: Dimension | null;
  canonicalUnit: string;
  limits?: { min: number; max: number } | undefined;
}

/** The metric as `core.metrics.list` describes it, which the module's rules take. */
function listed({ id, dimension, canonicalUnit, limits }: SeedMetric) {
  const quantity = (value: number) => ({ value, unit: canonicalUnit });
  const range = limits ? { min: quantity(limits.min), max: quantity(limits.max) } : null;
  return { id, dimension, canonicalUnit, limits: range } satisfies Partial<Metric>;
}

/** A later edit to a seeded goal, made at `at`; fields left out keep their value. */
export interface SeedGoalEdit {
  at: Date;
  /** In any unit of the metric's dimension, as the user typed it. */
  target?: Quantity;
  deadline?: string | null;
}

/**
 * One reach-a-value goal a seed builder tells the story of: set at `createdAt`, then optionally
 * edited and closed. Seeded as its row plus one history entry per change.
 */
export interface SeedGoal {
  /** A UUIDv7 stamped with `createdAt`. */
  id: string;
  metricId: string;
  direction: Direction;
  /** In any unit of the metric's dimension, as the user typed it. */
  target: Quantity;
  /** A calendar date in the user's timezone. */
  deadline: string | null;
  createdAt: Date;
  /** Oldest first. */
  edits: SeedGoalEdit[];
  closed: { at: Date; note: string | null } | null;
}

/** One version of a seeded goal's row, as the goal table holds it. */
export type SeedGoalVersion = Omit<GoalRow, "id" | "userId">;

function brokenSeed(goal: SeedGoal, why: string): Error {
  return new Error(`Seed goal ${goal.id} (${goal.metricId}) ${why}`);
}

/**
 * Every version `goal` passes through, oldest first, each checked with the rules `createGoal`,
 * `editGoal` and `closeGoal` enforce as of when it was made, on the user's calendar. Throws on a
 * version a user could not have made, or on any change after `now`.
 */
export function goalVersionsOf(
  goal: SeedGoal,
  declared: SeedMetric,
  now: Date,
  timeZone: string,
): SeedGoalVersion[] {
  const metric = listed(declared);
  const fail = (why: string) => brokenSeed(goal, why);
  const canonical = (target: Quantity) => {
    if (!convertible(target.unit, metric.canonicalUnit)) {
      throw fail(`targets ${target.unit}, not a unit of its metric`);
    }
    const value = inCanonicalUnit(target, metric).value;
    const rule = targetViolation(metric, value);
    if (rule) throw fail(`breaks a rule: ${rule}`);
    return value;
  };
  const checkDeadline = (deadline: string | null, at: Date) => {
    if (!deadlineNotPast(deadline, plainDateIn(at, timeZone))) {
      throw fail(`breaks a rule: ${GoalRule.InPast}`);
    }
  };
  const checkTime = (at: Date, previous: Date) => {
    if (at.getTime() > now.getTime()) throw fail("changes after the anchor");
    if (at.getTime() < previous.getTime()) throw fail("changes before its previous change");
  };

  checkTime(goal.createdAt, goal.createdAt);
  checkDeadline(goal.deadline, goal.createdAt);
  let current: SeedGoalVersion = {
    metricId: goal.metricId,
    kind: GoalKind.Reach,
    direction: goal.direction,
    target: canonical(goal.target),
    targetUnit: metric.canonicalUnit,
    deadline: goal.deadline,
    state: GoalState.Active,
    closingNote: null,
    closedAt: null,
    version: 1,
    createdAt: goal.createdAt,
    updatedAt: goal.createdAt,
  };
  const versions = [current];
  const next = (at: Date, changes: Partial<SeedGoalVersion>) => {
    checkTime(at, current.updatedAt);
    current = { ...current, ...changes, version: current.version + 1, updatedAt: at };
    versions.push(current);
  };

  for (const edit of goal.edits) {
    if (goal.closed && edit.at.getTime() > goal.closed.at.getTime()) {
      throw fail(`breaks a rule: ${GoalRule.Closed}`);
    }
    const changes: Partial<SeedGoalVersion> = {};
    const target = edit.target && canonical(edit.target);
    if (target !== undefined && target !== current.target) changes.target = target;
    if (edit.deadline !== undefined && edit.deadline !== current.deadline) {
      checkDeadline(edit.deadline, edit.at);
      changes.deadline = edit.deadline;
    }
    // `editGoal` stores nothing for an edit that changes nothing.
    if (Object.keys(changes).length === 0) throw fail("has an edit that changes nothing");
    next(edit.at, changes);
  }
  if (goal.closed) {
    const closingNote = normalizeNote(goal.closed.note);
    if (!noteFits(closingNote)) throw fail(`breaks a rule: ${GoalRule.TooLong}`);
    next(goal.closed.at, { state: GoalState.Closed, closingNote, closedAt: goal.closed.at });
  }
  return versions;
}

/** Throws unless each metric has at most one active goal at any instant. */
export function assertOneActivePerMetric(goals: readonly SeedGoal[]): void {
  const open = (goal: SeedGoal) => goal.createdAt.getTime();
  const close = (goal: SeedGoal) => goal.closed?.at.getTime() ?? Number.POSITIVE_INFINITY;
  for (const [index, goal] of goals.entries()) {
    const clash = goals
      .slice(index + 1)
      .find(
        (other) =>
          other.metricId === goal.metricId &&
          open(other) < close(goal) &&
          open(goal) < close(other),
      );
    if (clash) throw brokenSeed(clash, `breaks a rule: ${GoalRule.AlreadyActive}`);
  }
}
