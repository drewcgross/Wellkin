import { CapabilityError, ErrorCode, isWholeUnit, ValueRule, valueViolation } from "@wellkin/core";
import type { Metric } from "./metric-reads.ts";

// The Goals rules a goal must keep (spec #21 "Goals module"). Each broken rule is reported on the
// input field it concerns, as a `rule_violation` the UI shows inline.

export const GoalRule = {
  /** The metric already has an active goal: at most one per metric. */
  AlreadyActive: "already_active",
  /** The target is outside the metric's plausible range. */
  OutsideLimits: ValueRule.OutsideLimits,
  /** The target of a scale or count metric is not a whole number: neither has values between. */
  NotWholeNumber: ValueRule.NotWholeNumber,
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

/**
 * The rule a target (in the metric's canonical unit) breaks, if any: outside the metric's limits,
 * or, on a scale or count metric, not a whole number (core's `isWholeUnit`).
 */
export function targetViolation(
  metric: Pick<Metric, "canonicalUnit" | "limits">,
  target: number,
): GoalRule | undefined {
  const limits = metric.limits && { min: metric.limits.min.value, max: metric.limits.max.value };
  return valueViolation(target, limits, isWholeUnit(metric.canonicalUnit));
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
