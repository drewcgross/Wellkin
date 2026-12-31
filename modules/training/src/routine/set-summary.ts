import {
  type ExerciseSet,
  type ExerciseStep,
  type Recovery,
  RecoveryPer,
  SetKind,
} from "./routine-document.ts";
import type { Targets } from "./targets.ts";

// How an exercise's sets are summed up while they are closed.

const byName = (_: string, value: unknown): unknown =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).toSorted(([a], [b]) => (a < b ? -1 : 1)))
    : value;

/** Whether two plain values say the same, in whatever order they were filled in. */
export const same = (a: unknown, b: unknown) =>
  JSON.stringify(a, byName) === JSON.stringify(b, byName);

const allSame = (values: readonly unknown[]) => values.every((value) => same(value, values[0]));

/** The recovery after the set at `index`: never one after the last. */
export function recoveryAfter(step: ExerciseStep, index: number): Recovery | null {
  if (index >= step.sets.length - 1) return null;
  return step.recoveryPer === RecoveryPer.Set
    ? (step.sets[index]?.recovery ?? null)
    : step.recovery;
}

/** The one recovery between all the sets, that it varies, or null when none is stated. */
export function recoveryBetweenSets(step: ExerciseStep): Recovery | "varies" | null {
  const recoveries = step.sets.slice(1).map((_, index) => recoveryAfter(step, index));
  return allSame(recoveries) ? (recoveries[0] ?? null) : "varies";
}

/** Whether the sets say more than one line can: they differ, warm up, or carry notes. */
export const hasOwnSets = (step: ExerciseStep): boolean =>
  !allSame(step.sets.map(({ targets }) => targets)) ||
  step.sets.some(({ kind, note }) => kind === SetKind.WarmUp || note !== null) ||
  recoveryBetweenSets(step) === "varies";

/** The step's sets of `kind`. */
export const setsOf = <Set extends Pick<ExerciseSet, "kind">>(
  { sets }: { sets: readonly Set[] },
  kind: SetKind,
): Set[] => sets.filter((set) => set.kind === kind);

/** Sets of one kind in a row with the same targets. */
export interface SetRun {
  count: number;
  targets: Targets;
}

/** The working sets as runs of the same targets, in order: 2 × 5 at 80 kg, then 1 to failure. */
export const workingRuns = (step: ExerciseStep): SetRun[] => runsOf(step, SetKind.Working);

/** The step's sets of `kind` as runs of the same targets, in order. */
export function runsOf(step: ExerciseStep, kind: SetKind): SetRun[] {
  const runs: SetRun[] = [];
  for (const { targets } of setsOf(step, kind)) {
    const last = runs.at(-1);
    if (last && same(last.targets, targets)) last.count += 1;
    else runs.push({ count: 1, targets });
  }
  return runs;
}

/** Each set with its number among the warm-up sets or among the working sets. */
export function numberedSets<Set extends Pick<ExerciseSet, "kind">>({
  sets,
}: {
  sets: readonly Set[];
}): { set: Set; number: number }[] {
  const counted = { [SetKind.WarmUp]: 0, [SetKind.Working]: 0 };
  return sets.map((set) => ({ set, number: ++counted[set.kind] }));
}
