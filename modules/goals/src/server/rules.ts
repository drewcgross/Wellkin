import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { Metric } from "./metric-reads.ts";

// The Goals rules a goal must keep (spec #21 "Goals module"). Each broken rule is reported on the
// input field it concerns, as a `rule_violation` the UI shows inline.

export const GoalRule = {
  /** The metric already has an active goal: at most one per metric. */
  AlreadyActive: "already_active",
  /** The target is outside the metric's plausible range. */
  OutsideLimits: "outside_limits",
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

/** Whether a deadline (a calendar date) is today or later; dates compare as ISO strings. */
export function deadlineNotPast(deadline: string | null, today: string): boolean {
  return deadline === null || deadline >= today;
}

export const NOTE_MAX_LENGTH = 500;

/** Trimmed; an empty note is no note. */
export function normalizeNote(note: string | null | undefined): string | null {
  const trimmed = note?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

/** Whether a normalized note fits, counted in characters (code points), not UTF-16 units. */
export function noteFits(note: string | null): boolean {
  return note === null || Array.from(note).length <= NOTE_MAX_LENGTH;
}

export function failOnViolations(violations: readonly Violation[]): void {
  if (violations.length > 0) {
    throw new CapabilityError(ErrorCode.RuleViolation, "The goal breaks a rule", { violations });
  }
}
