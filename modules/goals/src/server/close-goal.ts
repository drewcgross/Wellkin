import { normalizeNote, noteFits } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { GoalState } from "../goal-terms.ts";
import { goalOutput } from "./goal.ts";
import { goalWithFacts } from "./goal-facts.ts";
import { goalMetric } from "./goal-metric.ts";
import {
  assertChangeable,
  expectedVersion,
  findOwnGoal,
  goalId,
  writeNextVersion,
} from "./goal-store.ts";
import { failOnViolations, GoalRule } from "./rules.ts";

const input = z.strictObject({
  id: goalId,
  note: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Why it closed: up to 500 characters; trimmed. Null or empty is none." }),
  expectedVersion,
});

export const closeGoal = defineCapability({
  id: "modules.goals.closeGoal",
  kind: "command",
  description:
    "Close an active goal now, with an optional note. A closed goal is read-only and can't be reopened; its progress is then as of closing, and its metric is free for a new goal. Fails with conflict if expectedVersion is not the goal's current version, with not_found if there is no such goal, with unavailable while no registered module offers its metric (the goal is then read-only), and with rule_violation, naming the field, when the goal is already closed (`state`) or the note is longer than 500 characters (`note`).",
  input,
  output: goalOutput,
  async handler(ctx, { id, note, expectedVersion: expected }) {
    const row = await findOwnGoal(ctx, id);
    assertChangeable(row, expected);
    await goalMetric(ctx, row);
    const closingNote = normalizeNote(note);
    if (!noteFits(closingNote)) failOnViolations([{ field: "note", rule: GoalRule.TooLong }]);
    const closed = await writeNextVersion(ctx, row, {
      state: GoalState.Closed,
      closingNote,
      closedAt: ctx.clock.now(),
    });
    return goalWithFacts(ctx, closed);
  },
});
