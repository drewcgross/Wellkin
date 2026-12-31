import {
  type Recovery,
  RecoveryPer,
  SETS_MAX,
  SetKind,
} from "../../../routine/routine-document.ts";
import { recoveryAfter, recoveryBetweenSets } from "../../../routine/set-summary.ts";
import type { TargetField } from "../../../routine/targets.ts";
import type { DraftExercise, DraftSet, DraftTargets } from "./draft-steps.ts";

// What the editor does to one exercise step's sets, together or one by one.
//
// A recovery belongs to its place, "after set 2", not to the set: moving or adding a set leaves
// the breaks where they are, and there is never one after the last.

/** The recovery after each set, the last one's always null. */
const recoveriesOf = (step: DraftExercise) =>
  step.sets.map((_, index) => recoveryAfter(step, index));

/** `step` with `sets`, and `recoveries` after them where its sets state their own. */
function withSets(
  step: DraftExercise,
  sets: readonly DraftSet[],
  recoveries: readonly (Recovery | null)[],
): DraftExercise {
  const own = step.recoveryPer === RecoveryPer.Set;
  return {
    ...step,
    sets: sets.map((set, index) => ({
      ...set,
      recovery: own && index < sets.length - 1 ? (recoveries[index] ?? null) : null,
    })),
  };
}

/** A set like `set` to fill in: a note says something of the one it is on. */
const copyOf = (set: DraftSet, id: string): DraftSet => ({ ...set, id, note: null });

/** Makes the step `count` sets long: more repeat the last set, fewer drop from the end. */
export function resize(step: DraftExercise, count: number, nextId: () => string): DraftExercise {
  const wanted = Math.min(Math.max(count, 1), SETS_MAX);
  if (wanted === step.sets.length) return step;
  // One recovery for them all stays one, its note too, and is kept while there is a single set.
  const isAlike = step.recoveryPer === RecoveryPer.Set && recoveryBetweenSets(step) !== "varies";
  let next = isAlike ? changeSharedRecovery(step, {}) : step;
  while (next.sets.length < wanted) next = addSet(next, SetKind.Working, nextId);
  return wanted < next.sets.length
    ? withSets(next, next.sets.slice(0, wanted), recoveriesOf(next))
    : next;
}

/** Adds a set after the last of its kind, a warm-up before the working sets, like that one. */
export function addSet(step: DraftExercise, kind: SetKind, nextId: () => string): DraftExercise {
  if (step.sets.length >= SETS_MAX) return step;
  const last = step.sets.findLastIndex((set) => set.kind === kind);
  const like = step.sets[last];
  const added: DraftSet = like
    ? copyOf(like, nextId())
    : { id: nextId(), kind, targets: {}, recovery: null, note: null };
  const at = like ? last + 1 : kind === SetKind.WarmUp ? 0 : step.sets.length;
  return insertSet(step, at, added);
}

function insertSet(step: DraftExercise, at: number, set: DraftSet): DraftExercise {
  // The break it adds is as long as the one before it, so "2 min after each" stays so; a note
  // says something of the break it is on, and stays there alone.
  const recoveries = recoveriesOf(step);
  const isLast = at === step.sets.length;
  const like = recoveries[isLast ? at - 2 : Math.max(at - 1, 0)] ?? null;
  const added = changedRecovery(like, { note: null });
  return withSets(
    step,
    step.sets.toSpliced(at, 0, set),
    // The last set had no break after it, so there the new one follows that set.
    recoveries.toSpliced(isLast ? at - 1 : at, 0, added),
  );
}

/** Copies the set `id`, its note too, to follow it. */
export function duplicateSet(step: DraftExercise, id: string, nextId: () => string): DraftExercise {
  const at = step.sets.findIndex((set) => set.id === id);
  const set = step.sets[at];
  if (set === undefined || step.sets.length >= SETS_MAX) return step;
  return insertSet(step, at + 1, { ...set, id: nextId() });
}

/** Removes the set `id`, unless it is the only one. */
export function removeSet(step: DraftExercise, id: string): DraftExercise {
  const at = step.sets.findIndex((set) => set.id === id);
  if (at < 0 || step.sets.length === 1) return step;
  return withSets(step, step.sets.toSpliced(at, 1), recoveriesOf(step).toSpliced(at, 1));
}

/** Whether the set `id` can move `by` one place: among its own kind, warm-ups staying first. */
export function canMoveSet({ sets }: DraftExercise, id: string, by: -1 | 1): boolean {
  const at = sets.findIndex((set) => set.id === id);
  return at >= 0 && sets[at + by]?.kind === sets[at]?.kind;
}

export function moveSet(step: DraftExercise, id: string, by: -1 | 1): DraftExercise {
  const at = step.sets.findIndex((each) => each.id === id);
  const set = step.sets[at];
  if (set === undefined || !canMoveSet(step, id, by)) return step;
  return withSets(step, step.sets.toSpliced(at, 1).toSpliced(at + by, 0, set), recoveriesOf(step));
}

/** Makes the set `id` the last of the warm-up sets. */
export function makeWarmUp(step: DraftExercise, id: string): DraftExercise {
  const set = step.sets.find((each) => each.id === id);
  if (set === undefined || set.kind === SetKind.WarmUp) return step;
  const others = step.sets.filter((each) => each.id !== id);
  const at = others.findLastIndex((each) => each.kind === SetKind.WarmUp) + 1;
  return withSets(
    step,
    others.toSpliced(at, 0, { ...set, kind: SetKind.WarmUp }),
    recoveriesOf(step),
  );
}

/** Changes the set `id`, or every set where they are edited together. */
const eachSet = (
  step: DraftExercise,
  id: string | null,
  change: (set: DraftSet) => DraftSet,
): DraftExercise => ({
  ...step,
  sets: step.sets.map((set) => (id === null || set.id === id ? change(set) : set)),
});

export const changeTargets = (
  step: DraftExercise,
  id: string | null,
  change: (targets: DraftTargets) => DraftTargets,
): DraftExercise => eachSet(step, id, (set) => ({ ...set, targets: change(set.targets) }));

/** `targets` with `field` as `target`, or without it. */
export function withTarget<Field extends TargetField>(
  targets: DraftTargets,
  field: Field,
  target: DraftTargets[Field] | null,
): DraftTargets {
  const { [field]: _, ...rest } = targets;
  return target === null || target === undefined ? rest : { ...rest, [field]: target };
}

export const noteSet = (step: DraftExercise, id: string, note: string): DraftExercise =>
  eachSet(step, id, (set) => ({ ...set, note: note === "" ? null : note }));

/** What is changed of a recovery: its time, which leaves its note, or its note. */
export type RecoveryChange = Partial<Recovery>;

/** `before` with `change`; none once it has neither a time nor a note. */
export const changedRecovery = (
  before: Recovery | null,
  change: RecoveryChange,
): Recovery | null => {
  const next = { time: null, note: null, ...before, ...change };
  return next.time === null && next.note === null ? null : next;
};

/** One recovery between all the sets. */
export function changeSharedRecovery(step: DraftExercise, change: RecoveryChange): DraftExercise {
  const before = recoveryBetweenSets(step);
  return {
    ...step,
    recoveryPer: RecoveryPer.Step,
    recovery: changedRecovery(before === "varies" ? null : before, change),
    sets: step.sets.map((set) => ({ ...set, recovery: null })),
  };
}

/** The recovery after the set `id` alone; each of the others keeps the one it had. */
export function changeRecoveryAfter(
  step: DraftExercise,
  id: string,
  change: RecoveryChange,
): DraftExercise {
  const recoveries = recoveriesOf(step).map((recovery, index) =>
    step.sets[index]?.id === id ? changedRecovery(recovery, change) : recovery,
  );
  return withSets({ ...step, recoveryPer: RecoveryPer.Set, recovery: null }, step.sets, recoveries);
}
