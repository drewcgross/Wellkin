import type { Quantity } from "@wellkin/core";
import { estimateOf } from "./estimates.ts";
import {
  type ExerciseStep,
  exercisesIn,
  type RoutineStep,
  type SeriesMember,
  type SeriesStep,
  StepKind,
  TargetsPer,
} from "./routine-document.ts";
import { recoveryAfter } from "./set-summary.ts";
import { TargetKind, type Targets, type TimeTarget } from "./targets.ts";

// How long a routine takes, worked out from its steps and never stored or entered
// (ROUTINE_BROWSE_DECISIONS.md, Time estimate).

const REP_MS = 5000;
const TO_FAILURE_MS = 60_000;
const MINUTE_MS = 60_000;
/** Estimates are rounded to this many minutes, and never shown as less. */
const ESTIMATE_STEP = 5;
/** How far apart an estimate's rounded ends are before both are shown. */
const WIDE = 10;

/** A routine's shortest and longest total; equal when no part is a range. */
export interface RoutineTime {
  low: Quantity<"ms">;
  high: Quantity<"ms">;
  /** Whether any part is worked out, from reps, failure or a pace, rather than a set time. */
  estimated: boolean;
}

/** One part's shortest and longest time in ms; null when it has no time to count. */
interface Part {
  low: number;
  high: number;
  estimated: boolean;
}

const NOTHING: Part = { low: 0, high: 0, estimated: false };

/** The parts one after another: null as soon as one has no time to count. */
function sum(parts: readonly (Part | null)[]): Part | null {
  let total = NOTHING;
  for (const part of parts) {
    if (part === null) return null;
    total = {
      low: total.low + part.low,
      high: total.high + part.high,
      estimated: total.estimated || part.estimated,
    };
  }
  return total;
}

const times = (part: Part | null, count: number): Part | null =>
  part && { ...part, low: part.low * count, high: part.high * count };

type Amount = Exclude<NonNullable<Targets["repetitions"]>, { kind: "to_failure" }> | TimeTarget;

const partOf = (amount: Amount, each: number, estimated: boolean): Part =>
  amount.kind === TargetKind.Fixed
    ? { low: amount.value.value * each, high: amount.value.value * each, estimated }
    : { low: amount.low.value * each, high: amount.high.value * each, estimated };

const setTime = (time: TimeTarget | null | undefined): Part | null =>
  time ? partOf(time, 1, false) : null;

/** One set or round aiming at `targets`: its own time where it states one, else worked out. */
function effortTime(targets: Targets): Part | null {
  const { duration, hold, repetitions } = targets;
  if (duration) return setTime(duration);
  const effort = hold ?? repetitions;
  if (effort?.kind === TargetKind.ToFailure) {
    return { low: TO_FAILURE_MS, high: TO_FAILURE_MS, estimated: true };
  }
  if (hold && hold.kind !== TargetKind.ToFailure) return setTime(hold);
  if (repetitions && repetitions.kind !== TargetKind.ToFailure) {
    return partOf(repetitions, REP_MS, true);
  }
  const paced = estimateOf(targets);
  return paced?.field === "duration"
    ? { low: paced.low.value, high: paced.high.value, estimated: true }
    : null;
}

/** How many times an exercise's targets are done: once for each side when they are per side. */
const sidesOf = ({ meaning }: Pick<ExerciseStep, "meaning">) =>
  meaning.laterality === "unilateral" ? 2 : 1;

const exerciseTime = (step: ExerciseStep): Part | null =>
  sum(
    step.sets.flatMap(({ targets }, index) => [
      times(effortTime(targets), sidesOf(step)),
      // A recovery that states no length only adds nothing: it isn't a part of its own.
      setTime(recoveryAfter(step, index)?.time) ?? NOTHING,
    ]),
  );

/** What one member of a series takes in all its rounds. */
function memberTime(member: SeriesMember, rounds: number): Part | null {
  if (member.kind === StepKind.Instruction) return NOTHING;
  if (member.kind === StepKind.Rest) return times(setTime(member.time), rounds);
  const { prescription } = member;
  const effort =
    prescription.per === TargetsPer.ByRound
      ? sum(prescription.rounds.map(effortTime))
      : times(effortTime(prescription.targets), rounds);
  return times(effort, sidesOf(member));
}

function seriesTime(series: SeriesStep): Part | null {
  if (exercisesIn([series]).length === 0) return null;
  return sum([
    ...series.steps.map((member) => memberTime(member, series.rounds)),
    times(setTime(series.recovery?.time) ?? NOTHING, series.rounds - 1),
  ]);
}

function stepTime(step: RoutineStep): Part | null {
  if (step.kind === StepKind.Exercise) return exerciseTime(step);
  if (step.kind === StepKind.Series) return seriesTime(step);
  return step.kind === StepKind.Instruction ? NOTHING : setTime(step.time);
}

/**
 * How long `steps` take in all, unrounded; null when an exercise, a series, a warm-up, a cooldown
 * or a rest has no time to count, or there is no exercise. Changing equipment is not counted.
 */
export function timeOf(steps: readonly RoutineStep[]): RoutineTime | null {
  if (exercisesIn(steps).length === 0) return null;
  const total = sum(steps.map(stepTime));
  return (
    total && {
      low: { value: total.low, unit: "ms" },
      high: { value: total.high, unit: "ms" },
      estimated: total.estimated,
    }
  );
}

/** An estimate to the nearest 5 minutes, and never none. */
const rounded = (ms: number) =>
  Math.max(ESTIMATE_STEP, Math.round(ms / MINUTE_MS / ESTIMATE_STEP) * ESTIMATE_STEP);

/** A routine's time as every screen shows it, in whole minutes. */
export interface ShownTime {
  /** "About": the minutes are an estimate's, rounded to the nearest 5. */
  about: boolean;
  low: number;
  /** The same as `low` unless a range is shown. */
  high: number;
}

/**
 * `time` as it is shown: set times to the minute; an estimate as its midpoint to the nearest 5
 * minutes, or as a range when its rounded ends are far enough apart.
 */
export function shownTime({ low, high, estimated }: RoutineTime): ShownTime {
  if (!estimated) {
    return {
      about: false,
      low: Math.round(low.value / MINUTE_MS),
      high: Math.round(high.value / MINUTE_MS),
    };
  }
  const [from, to] = [rounded(low.value), rounded(high.value)];
  if (to - from >= WIDE) return { about: true, low: from, high: to };
  const middle = rounded((low.value + high.value) / 2);
  return { about: true, low: middle, high: middle };
}
