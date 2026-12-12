import {
  CapabilityError,
  convertQuantity,
  dimensionOf,
  ErrorCode,
  isUnit,
  plainDateIn,
  type Quantity,
} from "@wellkin/core";
import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
} from "@wellkin/core/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { Direction, GoalKind, GoalState } from "../goal-terms.ts";
import { type GoalRow, goalOutput } from "./goal.ts";
import { goalWithFacts } from "./goal-facts.ts";
import { findMetric, type Metric, userTimeZone } from "./metric-reads.ts";
import {
  deadlineNotPast,
  failOnViolations,
  GoalRule,
  targetWithinLimits,
  type Violation,
} from "./rules.ts";
import { goal } from "./schema.ts";

const input = z.strictObject({
  id: z.uuidv7().meta({
    description:
      "A UUIDv7 the caller makes for the new goal. Retrying with the same id and input is safe: it stores the goal once.",
  }),
  metricId: z.string().min(1).meta({
    description: "A metric id from `core.metrics.list`, e.g. `modules.biometrics.weight`.",
  }),
  kind: z.literal(GoalKind.Reach).meta({
    description: "`reach`: reach a target value. The only kind in v1.",
  }),
  direction: z.enum(Object.values(Direction)).meta({
    description:
      "`at_most`: met at or below the target; `at_least`: met at or above it. Fixed once set.",
  }),
  target: z.strictObject({ value: z.number(), unit: z.string() }).meta({
    description: "In any unit of the metric's dimension; stored converted to its canonical unit.",
  }),
  deadline: z.iso
    .date()
    .nullable()
    .optional()
    .meta({ description: "A calendar date (YYYY-MM-DD) in the user's timezone; today or later." }),
});
type Input = z.output<typeof input>;

export const createGoal = defineCapability({
  id: "modules.goals.createGoal",
  kind: "command",
  description:
    "Set a goal to reach a target value of a metric (from `core.metrics.list`), at or below (`at_most`) or at or above (`at_least`) it, optionally by a deadline. The goal starts active. Idempotent on the caller-made id: a retry with the same input returns the stored goal (outcome `replayed`); different input under the same id fails with conflict. Fails with unavailable if no registered module offers the metric, and with rule_violation, naming each field, when the metric already has an active goal, the target is outside the metric's plausible range, or the deadline is before today in the user's timezone.",
  input,
  output: goalOutput,
  async handler(ctx, request) {
    const existing = await findGoal(ctx, request.id);
    if (existing) return replayOrConflict(ctx, existing, request);

    const metric = await findMetric(ctx, request.metricId);
    const target = inCanonicalUnit(request.target, metric);
    const deadline = request.deadline ?? null;
    const today = plainDateIn(ctx.clock.now(), await userTimeZone(ctx));
    const violations: Violation[] = [];
    if (await hasActiveGoal(ctx, request.metricId)) {
      violations.push({ field: "metricId", rule: GoalRule.AlreadyActive });
    }
    if (!targetWithinLimits(metric, target.value)) {
      violations.push({ field: "target", rule: GoalRule.OutsideLimits });
    }
    if (!deadlineNotPast(deadline, today)) {
      violations.push({ field: "deadline", rule: GoalRule.InPast });
    }
    failOnViolations(violations);

    const now = ctx.clock.now();
    const [inserted] = await ctx.db
      .insert(goal)
      .values({
        id: request.id,
        userId: ctx.userId,
        metricId: request.metricId,
        kind: request.kind,
        direction: request.direction,
        target: target.value,
        targetUnit: target.unit,
        deadline,
        state: GoalState.Active,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .returning();
    if (inserted) return outcome(CreateOutcome.Created, await goalWithFacts(ctx, inserted));
    // A concurrent call stored this id first, or another active goal on the metric.
    const raced = await findGoal(ctx, request.id);
    if (raced) return replayOrConflict(ctx, raced, request);
    failOnViolations([{ field: "metricId", rule: GoalRule.AlreadyActive }]);
    throw new Error(`Goal ${request.id} conflicted on insert for no known reason`);
  },
});

async function findGoal(ctx: CapabilityContext<"user">, id: string) {
  const [row] = await ctx.db.select().from(goal).where(eq(goal.id, id));
  return row;
}

async function hasActiveGoal(ctx: CapabilityContext<"user">, metricId: string) {
  const [row] = await ctx.db
    .select({ id: goal.id })
    .from(goal)
    .where(
      and(
        eq(goal.userId, ctx.userId),
        eq(goal.metricId, metricId),
        eq(goal.state, GoalState.Active),
      ),
    );
  return row !== undefined;
}

/** The target in the metric's canonical unit; a unit of another dimension is invalid input. */
function inCanonicalUnit(target: Quantity, metric: Metric): Quantity {
  if (dimensionOf(target.unit) !== metric.dimension) {
    throw new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", {
      issues: [
        { code: "custom", path: ["target", "unit"], message: `Not a unit of ${metric.dimension}` },
      ],
    });
  }
  if (!isUnit(metric.canonicalUnit)) {
    throw new Error(
      `Metric ${metric.id} has canonical unit ${metric.canonicalUnit}, unknown to core`,
    );
  }
  return convertQuantity(target, metric.canonicalUnit);
}

/** A retry of the same create replays it; anything else under that id is a conflict. */
async function replayOrConflict(ctx: CapabilityContext<"user">, row: GoalRow, request: Input) {
  const sameTarget =
    dimensionOf(request.target.unit) !== undefined &&
    isUnit(row.targetUnit) &&
    dimensionOf(request.target.unit) === dimensionOf(row.targetUnit) &&
    convertQuantity(request.target, row.targetUnit).value === row.target;
  const same =
    sameTarget &&
    row.userId === ctx.userId &&
    row.metricId === request.metricId &&
    row.kind === request.kind &&
    row.direction === request.direction &&
    row.deadline === (request.deadline ?? null);
  if (!same) throw new CapabilityError(ErrorCode.Conflict, "A different goal already has this id");
  return outcome(CreateOutcome.Replayed, await goalWithFacts(ctx, row));
}
