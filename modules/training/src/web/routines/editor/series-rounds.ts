import {
  RecoveryPer,
  ROUNDS_MAX,
  SetKind,
  StepKind,
  TargetsPer,
} from "../../../routine/routine-document.ts";
import { hasOwnSets } from "../../../routine/set-summary.ts";
import type {
  DraftExercise,
  DraftMember,
  DraftSeries,
  DraftSeriesExercise,
  DraftSet,
  DraftTargets,
} from "./draft-steps.ts";

// An exercise in a series is edited as an exercise step whose sets are the series' rounds, so its
// targets are typed, checked and varied just as a step's are. Rounds have no id or recovery of
// their own: a round's id is its place, `<exercise>.rounds.<index>`.

export const roundId = (memberId: string, index: number) => `${memberId}.rounds.${index}`;

const roundOf = (memberId: string, targets: DraftTargets, index: number): DraftSet => ({
  id: roundId(memberId, index),
  kind: SetKind.Working,
  targets,
  recovery: null,
  note: null,
});

/** `member` as an exercise step with a set for each of the series' `rounds`. */
export function roundsAsSets(member: DraftSeriesExercise, rounds: number): DraftExercise {
  const { prescription, ...exercise } = member;
  const targets =
    prescription.per === TargetsPer.ByRound
      ? prescription.rounds
      : Array.from({ length: rounds }, () => prescription.targets);
  return {
    ...exercise,
    sets: targets.map((each, index) => roundOf(member.id, each, index)),
    recoveryPer: RecoveryPer.Step,
    recovery: null,
  };
}

/** `step`, an exercise, for a series: each of its sets a round, or one target where all agree. */
export function setsAsRounds({
  sets,
  recovery: _recovery,
  recoveryPer: _per,
  ...exercise
}: DraftExercise): DraftSeriesExercise {
  const rounds = sets.map(({ targets }) => targets);
  const differ = hasOwnSets({
    ...exercise,
    recovery: null,
    recoveryPer: RecoveryPer.Step,
    sets: sets.map((set) => roundOf(exercise.id, set.targets, 0)),
  });
  return {
    ...exercise,
    prescription: differ
      ? { per: TargetsPer.ByRound, rounds }
      : { per: TargetsPer.EveryRound, targets: rounds[0] ?? {} },
  };
}

/** `member` for a series of `count` rounds: more repeat the last, fewer drop from the end. */
export function fitRounds(member: DraftMember, count: number): DraftMember {
  if (member.kind !== StepKind.Exercise || member.prescription.per !== TargetsPer.ByRound) {
    return member;
  }
  const { rounds } = member.prescription;
  const last = rounds.at(-1) ?? {};
  const fitted = Array.from({ length: count }, (_, index) => rounds[index] ?? last);
  return setsAsRounds(
    roundsAsSets({ ...member, prescription: { per: TargetsPer.ByRound, rounds: fitted } }, count),
  );
}

/** The series `count` rounds long, with the targets of each exercise that varies by round. */
export function resizeRounds(series: DraftSeries, count: number): DraftSeries {
  const rounds = Math.min(Math.max(count, 1), ROUNDS_MAX);
  if (rounds === series.rounds) return series;
  return {
    ...series,
    rounds,
    steps: series.steps.map((member) => fitRounds(member, rounds)),
  };
}

/** Gives the round `id` the targets of the first. */
export const sameAsFirst = (step: DraftExercise, id: string): DraftExercise => {
  const [first] = step.sets;
  if (first === undefined) return step;
  return {
    ...step,
    sets: step.sets.map((set) => (set.id === id ? { ...set, targets: first.targets } : set)),
  };
};
