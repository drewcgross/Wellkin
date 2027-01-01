import { CANONICAL_PACE_UNIT } from "@wellkin/core";
import type { z } from "zod";
import {
  RecoveryPer,
  type routineStepsInput,
  SetKind,
  StepKind,
  TargetsPer,
} from "../routine/routine-document.ts";
import { TargetKind } from "../routine/targets.ts";

// Short ways to write a routine's steps as they are sent, for the starter routines, seeds,
// stories and tests. Browser-safe.

export type StepInput = z.input<typeof routineStepsInput>[number];
type SeriesInput = Extract<StepInput, { kind: typeof StepKind.Series }>;
type MemberInput = SeriesInput["steps"][number];
type ExerciseInput = Extract<StepInput, { kind: typeof StepKind.Exercise }>;
type SetInput = ExerciseInput["sets"][number];
type SupportingKind = typeof StepKind.WarmUp | typeof StepKind.Cooldown | typeof StepKind.Rest;
type TargetsInput = SetInput["targets"];

/** `low` alone is a fixed value; with `high`, a range. */
const amount =
  <const Unit extends string>(unit: Unit, scale = 1) =>
  (low: number, high?: number) =>
    high === undefined
      ? ({ kind: TargetKind.Fixed, value: { value: low * scale, unit } } as const)
      : ({
          kind: TargetKind.Range,
          low: { value: low * scale, unit },
          high: { value: high * scale, unit },
        } as const);

export const reps = amount("count");
export const kilograms = amount("kg");
export const seconds = amount("ms", 1000);
export const minutes = amount("ms", 60_000);
export const meters = amount("m");
export const inReserve = amount("scale:0-10");
/** A pace in seconds per kilometer; `low` is the faster end. */
export const secondsPerKilometer = amount(CANONICAL_PACE_UNIT, 1000);
export const toFailure = { kind: TargetKind.ToFailure } as const;
export const setting = (text: string) => ({ kind: TargetKind.Text, text }) as const;

type Time = ReturnType<typeof seconds>;

const recoveryOf = (time: Time | undefined) => (time ? { time } : null);

interface SetOptions {
  warmUp?: boolean;
  recovery?: Time;
  note?: string;
}

/** Builders of steps whose ids come from `nextId`, so a seed's are the same on every run. */
export const stepBuilder = (nextId: () => string) => {
  const timed =
    <const Kind extends SupportingKind>(kind: Kind) =>
    (time?: Time, note?: string) => ({ id: nextId(), kind, time: time ?? null, note });

  /** One set of an exercise step. */
  const set = (targets: TargetsInput, { warmUp, recovery, note }: SetOptions = {}): SetInput => ({
    id: nextId(),
    kind: warmUp ? SetKind.WarmUp : SetKind.Working,
    targets,
    recovery: recoveryOf(recovery),
    note,
  });

  return {
    warmUp: timed(StepKind.WarmUp),
    cooldown: timed(StepKind.Cooldown),
    rest: timed(StepKind.Rest),
    instruction: (text?: string) => ({ id: nextId(), kind: StepKind.Instruction, text }),
    set,
    /** `count` identical sets, with one recovery between them. */
    exercise: (
      exerciseId: string,
      count: number,
      targets: TargetsInput = {},
      { recovery, note }: { recovery?: Time; note?: string } = {},
    ): ExerciseInput => ({
      id: nextId(),
      kind: StepKind.Exercise,
      exerciseId,
      sets: Array.from({ length: count }, () => set(targets)),
      recoveryPer: RecoveryPer.Step,
      recovery: recoveryOf(recovery),
      note,
    }),
    /** Sets of their own, each with its recovery. */
    exerciseBySet: (
      exerciseId: string,
      sets: SetInput[],
      { note }: { note?: string } = {},
    ): ExerciseInput => ({
      id: nextId(),
      kind: StepKind.Exercise,
      exerciseId,
      sets,
      recoveryPer: RecoveryPer.Set,
      recovery: null,
      note,
    }),
    /** An exercise in a series: one set of targets for every round, or a list, one per round. */
    member: (
      exerciseId: string,
      targets: TargetsInput | TargetsInput[] = {},
      note?: string,
    ): MemberInput => ({
      id: nextId(),
      kind: StepKind.Exercise,
      exerciseId,
      prescription: Array.isArray(targets)
        ? { per: TargetsPer.ByRound, rounds: targets }
        : { per: TargetsPer.EveryRound, targets },
      note,
    }),
    series: (
      rounds: number,
      steps: MemberInput[],
      { recovery, note }: { recovery?: Time; note?: string } = {},
    ): SeriesInput => ({
      id: nextId(),
      kind: StepKind.Series,
      rounds,
      steps,
      recovery: recoveryOf(recovery),
      note,
    }),
  };
};
