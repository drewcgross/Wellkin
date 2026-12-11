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
export const NOTE_MAX_LENGTH = 500;

/** Trimmed; an empty note is no note. */
export function normalizeNote(note: string | null | undefined): string | null {
  const trimmed = note?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

export interface ReadingCandidate {
  /** In the measure's canonical unit. */
  value: number;
  takenAt: Date;
  /** Already normalized. Its length is counted in characters (code points), not UTF-16 units. */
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
  if (candidate.note !== null && Array.from(candidate.note).length > NOTE_MAX_LENGTH) {
    violations.push({ field: "note", rule: ReadingRule.TooLong });
  }
  return violations;
}
