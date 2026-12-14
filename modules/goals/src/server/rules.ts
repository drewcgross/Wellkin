import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { Metric } from "./metric-reads.ts";

// The Goals rules a goal must keep (spec #21 "Goals module"). Each broken rule is reported on the
// input field it concerns, as a `rule_violation` the UI shows inline.

export const GoalRule = {
  /** The metric already has an active goal: at most one per metric. */
  AlreadyActive: "already_active",
  /** The target is outside the metric's plausible range. */
  OutsideLimits: "outside_limits",
  /** The target of a scale metric is not a whole number: a scale has no values between. */
  NotWholeNumber: "not_whole_number",
  /** The deadline is before today in the user's timezone. */
  InPast: "in_past",
  /** The goal is closed, so read-only. */
  Closed: "closed",
  /** The closing note is longer than its maximum. */
  TooLong: "too_long",
} as const;
export type GoalRule = (typeof GoalRule)[keyof typeof GoalRule];

export interface Violation {
  field: "metricId" | "target" | "deadline" | "state" | "note";
  rule: GoalRule;
}

/** Whether a target (in the metric's canonical unit) is within the metric's limits, if any. */
export function targetWithinLimits(metric: Pick<Metric, "limits">, target: number): boolean {
  return (
    metric.limits === null ||
    (target >= metric.limits.min.value && target <= metric.limits.max.value)
  );
}

/**
 * The rule a target (in the metric's canonical unit) breaks, if any: outside the metric's limits,
 * or, on a scale metric (no dimension), not a whole number.
 */
export function targetViolation(
  metric: Pick<Metric, "dimension" | "limits">,
  target: number,
): GoalRule | undefined {
  if (metric.dimension === null && !Number.isInteger(target)) return GoalRule.NotWholeNumber;
  return targetWithinLimits(metric, target) ? undefined : GoalRule.OutsideLimits;
}

/** Whether a deadline (a calendar date) is today or later; dates compare as ISO strings. */
export function deadlineNotPast(deadline: string | null, today: string): boolean {
  return deadline === null || deadline >= today;
}

export function failOnViolations(violations: readonly Violation[]): void {
  if (violations.length > 0) {
    throw new CapabilityError(ErrorCode.RuleViolation, "The goal breaks a rule", { violations });
  }
}
