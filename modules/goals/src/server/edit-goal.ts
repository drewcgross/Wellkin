import { plainDateIn } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { goalOutput } from "./goal.ts";
import { goalWithFacts } from "./goal-facts.ts";
import { goalMetric } from "./goal-metric.ts";
import {
  assertChangeable,
  expectedVersion,
  findOwnGoal,
  type GoalChanges,
  goalId,
  writeNextVersion,
} from "./goal-store.ts";
import { userTimeZone } from "./metric-reads.ts";
import {
  deadlineNotPast,
  failOnViolations,
  GoalRule,
  targetViolation,
  type Violation,
} from "./rules.ts";
import { inCanonicalUnit } from "./target-unit.ts";

const input = z.strictObject({
  id: goalId,
  target: z.strictObject({ value: z.number(), unit: z.string() }).optional().meta({
    description:
      "In any unit of the metric's dimension, or a scale metric's own unit; stored converted.",
  }),
  deadline: z.iso.date().nullable().optional().meta({
    description:
      "A calendar date (YYYY-MM-DD) in the user's timezone, today or later; null clears it.",
  }),
  expectedVersion,
});

export const editGoal = defineCapability({
  id: "modules.goals.editGoal",
  kind: "command",
  description:
    "Change an active goal's target (in any unit of the metric's dimension) and deadline. Fields left out keep their value; the metric and direction cannot change. Returns the goal with fresh progress; an edit that changes nothing stores nothing. Fails with conflict if expectedVersion is not the goal's current version, with not_found if there is no such goal, with unavailable while no registered module offers its metric (the goal is then read-only), and with rule_violation, naming each field, when the goal is closed (`state`), a changed target is outside the metric's plausible range (`outside_limits`) or not a whole number on a scale or count metric (`not_whole_number`), or a changed deadline is before today in the user's timezone.",
  input,
  output: goalOutput,
  async handler(ctx, { id, target, deadline, expectedVersion: expected }) {
    const row = await findOwnGoal(ctx, id);
    assertChangeable(row, expected);
    const metric = await goalMetric(ctx, row);

    const changes: GoalChanges = {};
    const violations: Violation[] = [];
    const canonical = target && inCanonicalUnit(target, metric).value;
    if (canonical !== undefined && canonical !== row.target) {
      changes.target = canonical;
      const targetRule = targetViolation(metric, canonical);
      if (targetRule) violations.push({ field: "target", rule: targetRule });
    }
    // A deadline left as it was is not re-checked, so a passed one survives a target edit.
    if (deadline !== undefined && deadline !== row.deadline) {
      changes.deadline = deadline;
      const today = plainDateIn(ctx.clock.now(), await userTimeZone(ctx));
      if (!deadlineNotPast(deadline, today)) {
        violations.push({ field: "deadline", rule: GoalRule.InPast });
      }
    }
    failOnViolations(violations);

    if (Object.keys(changes).length === 0) return goalWithFacts(ctx, row);
    return goalWithFacts(ctx, await writeNextVersion(ctx, row, changes));
  },
});
