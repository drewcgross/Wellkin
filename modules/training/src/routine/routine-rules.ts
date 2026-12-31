import { ValueRule, valueViolation } from "@wellkin/core";
import { HOUR_MS, performanceFieldOf } from "../vocabulary/performance-fields.ts";
import {
  PRESCRIPTIONS_MAX,
  RecoveryPer,
  ROUNDS_MAX,
  type RoutineStep,
  type SeriesExercise,
  type SeriesStep,
  StepKind,
  TargetsPer,
} from "./routine-document.ts";
import {
  endsOf,
  isRecorded,
  PACE_TARGET,
  type Target,
  TargetKind,
  type Targets,
  type TimeTarget,
} from "./targets.ts";

// The rules a routine's steps keep to be saved, shared by the server, whose check counts, and the
// editor. Which exercises may be used is the server's alone. A routine that keeps them all may
// still not be ready: see `routine-readiness.ts`.

/** The rules a routine can break, as `rule_violation` names them, beside Core's `ValueRule`. */
export const RoutineRule = {
  ...ValueRule,
  Required: "required",
  /** A range whose low end isn't below its high end. */
  NotARange: "not_a_range",
  /** A target on a field the exercise, as the step adopted it, doesn't record. */
  NotRecorded: "not_recorded",
  /** Reps in reserve on a set done to failure. */
  WithFailure: "with_failure",
  /** A duration beside a distance. */
  WithDistance: "with_distance",
  /** A recovery on a set whose step states it once, or on a step whose sets each state theirs. */
  RecoveryElsewhere: "recovery_elsewhere",
  /** A recovery after the last set. */
  AfterLastSet: "after_last_set",
  /** Targets by round that aren't one per round. */
  NotEveryRound: "not_every_round",
  /** An id used twice in the routine. */
  Repeated: "repeated",
  TooMany: "too_many",
  /** An exercise the author can't see, or that a Wellkin routine can't use. */
  Unknown: "unknown",
  Retired: "retired",
} as const;
export type RoutineRule = (typeof RoutineRule)[keyof typeof RoutineRule];

/**
 * What broke a rule: `<id of the step or set>.<part>`, such as `<set id>.targets.load`; a round's
 * is `<step id>.rounds.<index>.<part>`. By id, not position, so it survives a move.
 */
export interface RoutineViolation {
  field: string;
  rule: RoutineRule;
}

const SECOND_MS = 1000;

/** Between a sprint faster than any vehicle here and a standstill; never zero. */
export const PACE_LIMITS = { min: 10 * SECOND_MS, max: 3 * HOUR_MS };
/** What a break or a recovery may last. */
export const TIME_LIMITS = { min: 0, max: 24 * HOUR_MS };

function boundsOf(field: string): { limits: { min: number; max: number }; whole: boolean } | null {
  if (field === PACE_TARGET) return { limits: PACE_LIMITS, whole: false };
  const found = performanceFieldOf(field);
  return found && "limits" in found ? { limits: found.limits, whole: found.whole } : null;
}

/** The rule an amount breaks, if any: each end against the bounds, then their order. */
function amountViolation(
  target: Target,
  bounds: { limits: { min: number; max: number }; whole: boolean } | null,
): RoutineRule | undefined {
  if (target.kind !== TargetKind.Fixed && target.kind !== TargetKind.Range) return undefined;
  const { low, high } = endsOf(target);
  for (const end of [low, high]) {
    const broken = valueViolation(end, bounds?.limits ?? null, bounds?.whole ?? false);
    if (broken) return broken;
  }
  return target.kind === TargetKind.Range && low >= high ? RoutineRule.NotARange : undefined;
}

/** The rules one set's or round's targets break, by field, given what the exercise records. */
export function targetViolations(
  targets: Targets,
  performanceFields: readonly string[],
): { field: string; rule: RoutineRule }[] {
  const toFailure = [targets.repetitions, targets.hold].some(
    (target) => target?.kind === TargetKind.ToFailure,
  );
  return Object.entries(targets).flatMap(([field, target]) => {
    if (target === undefined) return [];
    const rule = !isRecorded(field, performanceFields)
      ? RoutineRule.NotRecorded
      : field === "reps-in-reserve" && toFailure
        ? RoutineRule.WithFailure
        : field === "duration" && targets.distance !== undefined
          ? RoutineRule.WithDistance
          : amountViolation(target, boundsOf(field));
    return rule ? [{ field, rule }] : [];
  });
}

const timeViolation = (time: TimeTarget | null | undefined) =>
  time ? amountViolation(time, { limits: TIME_LIMITS, whole: false }) : undefined;

const prescriptionsOf = (member: SeriesExercise) =>
  member.prescription.per === TargetsPer.ByRound
    ? member.prescription.rounds
    : [member.prescription.targets];

/** How many sets of targets `step` holds: a series exercise's rounds count where they differ. */
export function prescriptionsIn(step: RoutineStep | SeriesStep["steps"][number]): number {
  if (step.kind === StepKind.Series) {
    return step.steps.reduce((held, member) => held + prescriptionsIn(member), 0);
  }
  if (step.kind !== StepKind.Exercise) return 0;
  return "sets" in step ? step.sets.length : prescriptionsOf(step).length;
}

/** Every rule `steps` break that needs no stored exercise, in order; empty when they may be saved. */
export function stepViolations(steps: readonly RoutineStep[]): RoutineViolation[] {
  const violations: RoutineViolation[] = [];
  const add = (field: string, rule: RoutineRule | undefined) => {
    if (rule) violations.push({ field, rule });
  };
  const seen = new Set<string>();
  const addId = (id: string) => {
    if (seen.has(id)) add(`${id}.id`, RoutineRule.Repeated);
    seen.add(id);
  };

  const checkMember = (member: SeriesExercise, rounds: number) => {
    const each = prescriptionsOf(member);
    const varied = member.prescription.per === TargetsPer.ByRound;
    if (varied && each.length !== rounds) add(`${member.id}.rounds`, RoutineRule.NotEveryRound);
    each.forEach((targets, index) => {
      const at = varied ? `${member.id}.rounds.${index}` : `${member.id}.targets`;
      for (const { field, rule } of targetViolations(targets, member.meaning.performanceFields)) {
        add(`${at}.${field}`, rule);
      }
    });
  };

  for (const step of steps) {
    addId(step.id);
    switch (step.kind) {
      case StepKind.WarmUp:
      case StepKind.Cooldown:
      case StepKind.Rest:
        add(`${step.id}.time`, timeViolation(step.time));
        break;
      case StepKind.Instruction:
        break;
      case StepKind.Exercise: {
        const perStep = step.recoveryPer === RecoveryPer.Step;
        add(
          `${step.id}.recovery`,
          !perStep && step.recovery
            ? RoutineRule.RecoveryElsewhere
            : timeViolation(step.recovery?.time),
        );
        step.sets.forEach((set, index) => {
          addId(set.id);
          for (const { field, rule } of targetViolations(
            set.targets,
            step.meaning.performanceFields,
          )) {
            add(`${set.id}.targets.${field}`, rule);
          }
          if (!set.recovery) return;
          add(
            `${set.id}.recovery`,
            perStep
              ? RoutineRule.RecoveryElsewhere
              : index === step.sets.length - 1
                ? RoutineRule.AfterLastSet
                : timeViolation(set.recovery.time),
          );
        });
        break;
      }
      case StepKind.Series:
        add(`${step.id}.rounds`, valueViolation(step.rounds, { min: 1, max: ROUNDS_MAX }, true));
        add(`${step.id}.recovery`, timeViolation(step.recovery?.time));
        for (const member of step.steps) {
          addId(member.id);
          if (member.kind === StepKind.Exercise) checkMember(member, step.rounds);
          if (member.kind === StepKind.Rest) add(`${member.id}.time`, timeViolation(member.time));
        }
        break;
    }
  }
  const prescriptions = steps.reduce((held, step) => held + prescriptionsIn(step), 0);
  if (prescriptions > PRESCRIPTIONS_MAX) add("steps", RoutineRule.TooMany);
  return violations;
}
