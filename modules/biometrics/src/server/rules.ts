import {
  CapabilityError,
  ErrorCode,
  isWholeUnit,
  noteFits,
  ValueRule,
  valueViolation as limitsViolation,
} from "@wellkin/core";
import { catalogueUnit, type ConfiguredMeasure, isScale, type Limits } from "../catalogue.ts";
import { type CustomAssessment, customUnit } from "../custom-measure.ts";
import { isRecordable } from "../derived.ts";

// The Biometrics rules a recording and its readings must keep (spec #21 "Rules", spec #51). Each
// broken rule is reported on the input field it concerns, as a `rule_violation` the UI shows inline.

export const ReadingRule = {
  OutsideLimits: ValueRule.OutsideLimits,
  /** A value on a scale, or of a count, that is not a whole number. */
  NotWholeNumber: ValueRule.NotWholeNumber,
  InFuture: "in_future",
  TooLong: "too_long",
  /** The measure is derived: Wellkin calculates it, so it can't be recorded or checked in. */
  NotRecordable: "not_recordable",
} as const;
export type ReadingRule = (typeof ReadingRule)[keyof typeof ReadingRule];

/** The rule a check-in's or tracking group's member breaks when it is not one the set may hold. */
export const MemberRule = {
  /** A check-in's member the user cannot record. */
  NotRecordable: ReadingRule.NotRecordable,
  /** A tracking group's member the user cannot see. */
  UnknownMeasure: "unknown_measure",
} as const;
export type MemberRule = (typeof MemberRule)[keyof typeof MemberRule];

/** The rule a create breaks, on `id`, when the user already keeps as many as they may. */
export const TOO_MANY = "too_many";

/** The rule_violation for a create when the user already keeps as many `what` as they may. */
export function tooMany(what: string): CapabilityError {
  return new CapabilityError(ErrorCode.RuleViolation, `Too many ${what}`, {
    violations: [{ field: "id", rule: TOO_MANY }],
  });
}

export interface Violation {
  /** The input field, e.g. `takenAt` or `readings.1.value`. */
  field: string;
  rule: ReadingRule;
}

/** A recording may be taken up to this far ahead of server now, to absorb clock skew. */
const FUTURE_TOLERANCE_MS = 5 * 60_000;

/**
 * What a reading's value must keep, in its definition's unit: a quantity's plausible limits, or a
 * scale's bounds (inclusive); whole numbers on a scale or a count (core's `isWholeUnit`).
 */
export interface ValueLimits {
  limits: Limits;
  whole: boolean;
}

/** What a catalogue measure's values must keep, as configured. */
export function valueRuleOf(entry: ConfiguredMeasure): ValueLimits {
  return {
    limits: isScale(entry) ? entry.scale : entry.limits,
    whole: isWholeUnit(catalogueUnit(entry)),
  };
}

/** What a custom measure's values must keep under its current definition. */
export function customValueRule(custom: CustomAssessment): ValueLimits {
  return {
    limits: custom.scale ?? custom.quantity.limits,
    whole: isWholeUnit(customUnit(custom)),
  };
}

/** The rule a reading's value breaks, if any. `value` is in the definition's canonical unit. */
export function valueViolation(
  value: number,
  { limits, whole }: ValueLimits,
): ValueRule | undefined {
  return limitsViolation(value, limits, whole);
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
