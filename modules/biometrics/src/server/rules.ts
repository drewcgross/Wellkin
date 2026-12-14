import { noteFits } from "@wellkin/core";
import type { Limits } from "../catalogue.ts";
import { isRecordable } from "../derived.ts";

// The Biometrics rules a recording and its readings must keep (spec #21 "Rules", spec #51). Each
// broken rule is reported on the input field it concerns, as a `rule_violation` the UI shows inline.

export const ReadingRule = {
  OutsideLimits: "outside_limits",
  InFuture: "in_future",
  TooLong: "too_long",
  /** The measure is derived: Wellkin calculates it, so it can't be recorded or checked in. */
  NotRecordable: "not_recordable",
} as const;
export type ReadingRule = (typeof ReadingRule)[keyof typeof ReadingRule];

export interface Violation {
  /** The input field, e.g. `takenAt` or `readings.1.value`. */
  field: string;
  rule: ReadingRule;
}

/** A recording may be taken up to this far ahead of server now, to absorb clock skew. */
const FUTURE_TOLERANCE_MS = 5 * 60_000;

/** The rule a reading's value breaks, if any. `value` is in the definition's canonical unit. */
export function valueViolation(value: number, limits: Limits): ReadingRule | undefined {
  return value < limits.min || value > limits.max ? ReadingRule.OutsideLimits : undefined;
}

/** A `NotRecordable` violation for each of `measureIds` that is derived, on `fieldOf(index)`. */
export function recordableViolations(
  measureIds: readonly string[],
  fieldOf: (index: number) => string,
): Violation[] {
  return measureIds.flatMap((id, index) =>
    isRecordable(id) ? [] : [{ field: fieldOf(index), rule: ReadingRule.NotRecordable }],
  );
}

export interface RecordingCandidate {
  takenAt: Date;
  /** Already normalized (core's normalizeNote). */
  note: string | null;
}

/** Every rule a recording's time and note break, in field order; empty when it may be stored. */
export function recordingViolations(candidate: RecordingCandidate, now: Date): Violation[] {
  const violations: Violation[] = [];
  if (candidate.takenAt.getTime() > now.getTime() + FUTURE_TOLERANCE_MS) {
    violations.push({ field: "takenAt", rule: ReadingRule.InFuture });
  }
  if (!noteFits(candidate.note)) {
    violations.push({ field: "note", rule: ReadingRule.TooLong });
  }
  return violations;
}
