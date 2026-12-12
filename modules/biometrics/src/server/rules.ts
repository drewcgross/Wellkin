import { noteFits } from "@wellkin/core";
import type { Limits } from "../catalogue.ts";

// The Biometrics rules a reading must keep (spec #21 "Rules"). Each broken rule is reported on
// the input field it concerns, as a `rule_violation` the UI shows inline.

export const ReadingRule = {
  OutsideLimits: "outside_limits",
  InFuture: "in_future",
  TooLong: "too_long",
} as const;
export type ReadingRule = (typeof ReadingRule)[keyof typeof ReadingRule];

export interface Violation {
  field: "value" | "takenAt" | "note";
  rule: ReadingRule;
}

/** A reading may be taken up to this far ahead of server now, to absorb clock skew. */
const FUTURE_TOLERANCE_MS = 5 * 60_000;

export interface ReadingCandidate {
  /** In the measure's canonical unit. */
  value: number;
  takenAt: Date;
  /** Already normalized (core's normalizeNote). */
  note: string | null;
}

/** Every rule `candidate` breaks, in field order; empty when it may be stored. */
export function readingViolations(
  candidate: ReadingCandidate,
  limits: Limits,
  now: Date,
): Violation[] {
  const violations: Violation[] = [];
  if (candidate.value < limits.min || candidate.value > limits.max) {
    violations.push({ field: "value", rule: ReadingRule.OutsideLimits });
  }
  if (candidate.takenAt.getTime() > now.getTime() + FUTURE_TOLERANCE_MS) {
    violations.push({ field: "takenAt", rule: ReadingRule.InFuture });
  }
  if (!noteFits(candidate.note)) {
    violations.push({ field: "note", rule: ReadingRule.TooLong });
  }
  return violations;
}
