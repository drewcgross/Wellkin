import {
  RecoveryPer,
  SERIES_STEPS_MAX,
  SETS_MAX,
  SetKind,
  StepKind,
  TargetsPer,
} from "../../../routine/routine-document.ts";
import { setsOf } from "../../../routine/set-summary.ts";
import type { DraftAny, DraftExercise, DraftMember, DraftSeries, DraftSet } from "./draft-steps.ts";
import { exerciseAt, inStep } from "./editor-state.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { fitRounds, roundId, roundsAsSets, setsAsRounds } from "./series-rounds.ts";
import { changedRecovery, changeTargets, type RecoveryChange } from "./set-operations.ts";
import { findStep, replaceStep, seriesHolding, seriesIn } from "./step-places.ts";

// What the editor does to a series, and to a step that moves into one or out again. Undo, not
// moving it back, is what restores a step exactly.

const NEW_ROUNDS = 3;

const newSeries = (id: string, rounds: number, steps: DraftMember[]): DraftSeries => ({
  id,
  kind: StepKind.Series,
  rounds,
  steps,
  recovery: null,
  note: null,
});

/** Adds a series with nothing in it at the end. */
export const addSeries = (draft: RoutineDraft, id: string): RoutineDraft => ({
  ...draft,
  steps: [...draft.steps, newSeries(id, NEW_ROUNDS, [])],
});

export const hasRoom = ({ steps }: DraftSeries): boolean => steps.length < SERIES_STEPS_MAX;

/** Which series a step moves into: one that is there, by its id, or a new one in its place. */
export type SeriesChoice = { kind: "existing" | "new"; id: string };

/** The series the step `id` can move into; none for one that is in a series or never goes in one. */
export function choicesFor(draft: RoutineDraft, id: string): DraftSeries[] {
  const step = findStep(draft, id);
  const fits =
    step?.kind === StepKind.Exercise ||
    step?.kind === StepKind.Rest ||
    step?.kind === StepKind.Instruction;
  return fits && seriesHolding(draft, id) === undefined ? seriesIn(draft).filter(hasRoom) : [];
}

/** Whether `step` can start a series: a rest or an instruction alone would leave it empty. */
export const startsSeries = (step: DraftAny): step is DraftExercise =>
  step.kind === StepKind.Exercise && "sets" in step;

/** The sets of `step` a series' rounds take: the working sets, or every one if all are warm-ups. */
function setsKept(step: DraftExercise) {
  const working = setsOf(step, SetKind.Working);
  return working.length > 0 ? working : step.sets;
}

/**
 * How many of `step`'s sets are lost where only the first `count` are kept: none while they are
 * all the same, as those kept say everything.
 */
function lostAfter(step: DraftExercise, count: number, { unusable }: RoutineDraft): number {
  const isVaried = setsAsRounds(step).prescription.per === TargetsPer.ByRound;
  const extra = step.sets.slice(count);
  const isTyped = extra.some(({ id }) => Object.keys(unusable).some((name) => isOf(name, id)));
  return isVaried || isTyped ? extra.length : 0;
}

/**
 * What `step` can't take into the series `to`: its warm-up sets, its other sets past the series'
 * rounds where they differ, and the notes on its sets and their recovery. A new series has a round for each set.
 */
export function lostInSeries(
  draft: RoutineDraft,
  step: DraftAny,
  to: SeriesChoice,
): { warmUps: number; sets: number; notes: number } {
  if (!startsSeries(step)) return { warmUps: 0, sets: 0, notes: 0 };
  const kept = setsKept(step);
  const series = seriesIn(draft).find(({ id }) => id === to.id);
  const rounds = series?.rounds ?? kept.length;
  return {
    warmUps: step.sets.length - kept.length,
    sets: lostAfter({ ...step, sets: kept }, rounds, draft),
    notes: [...kept.map(({ note }) => note), ...recoveryNotesOf(step, kept)].filter(
      (note) => note !== null,
    ).length,
  };
}

/** The note on each recovery after the sets `kept`, or the one between all of `step`'s. */
function recoveryNotesOf(step: DraftExercise, kept: readonly DraftSet[]): (string | null)[] {
  const isShared = step.recoveryPer === RecoveryPer.Step;
  const after = step.sets.slice(0, -1).filter((set) => kept.includes(set));
  const recoveries = isShared
    ? step.sets.length > 1
      ? [step.recovery]
      : []
    : after.map(({ recovery }) => recovery);
  return recoveries.map((recovery) => recovery?.note ?? null);
}

/** How many rounds of the exercise `id` are lost outside its series: those past a step's sets. */
export function lostOutOfSeries(draft: RoutineDraft, id: string): number {
  const step = exerciseAt(draft, id);
  return step === undefined ? 0 : lostAfter(step, SETS_MAX, draft);
}

/**
 * Moves the step `id` into a series: to its end, or into a new one with a round for each of its
 * working sets. Each round takes the targets of the set done then; the series' own recovery
 * stands in for the one between sets.
 */
export function moveIntoSeries(draft: RoutineDraft, id: string, to: SeriesChoice): RoutineDraft {
  const step = draft.steps.find((each) => each.id === id);
  if (step === undefined) return draft;
  if (to.kind === "new") {
    if (!startsSeries(step)) return draft;
    const kept = setsKept(step);
    const member = setsAsRounds({ ...step, sets: kept });
    return renamed(replaceStep(draft, id, newSeries(to.id, kept.length, [member])), roundsOf(step));
  }
  const series = choicesFor(draft, id).find((each) => each.id === to.id);
  if (series === undefined || step.kind === StepKind.Series) return draft;
  if (step.kind === StepKind.WarmUp || step.kind === StepKind.Cooldown) return draft;
  const member: DraftMember = startsSeries(step)
    ? fitRounds(setsAsRounds({ ...step, sets: setsKept(step) }), series.rounds)
    : step;
  const without = { ...draft, steps: draft.steps.filter((each) => each !== step) };
  const joined = replaceStep(without, series.id, { ...series, steps: [...series.steps, member] });
  return startsSeries(step) ? renamed(joined, roundsOf(step)) : joined;
}

/** What each set kept is called as a round. */
const roundsOf = (step: DraftExercise) =>
  setsKept(step).map((set, index): [string, string] => [set.id, roundId(step.id, index)]);

/**
 * Moves the step `id` out of its series, to follow it. An exercise has a set for each round, with
 * that round's targets, as far as a step has room for sets.
 */
export function moveOutOfSeries(
  draft: RoutineDraft,
  id: string,
  nextId: () => string,
): RoutineDraft {
  const series = seriesHolding(draft, id);
  const member = series?.steps.find((each) => each.id === id);
  if (series === undefined || member === undefined) return draft;
  const left = { ...series, steps: series.steps.filter((each) => each !== member) };
  if (member.kind !== StepKind.Exercise) return replaceStep(draft, series.id, left, member);
  const step = roundsAsSets(member, series.rounds);
  const names = new Map(step.sets.slice(0, SETS_MAX).map((set) => [set.id, nextId()]));
  const sets = step.sets.flatMap((set) => {
    const setId = names.get(set.id);
    return setId === undefined ? [] : [{ ...set, id: setId }];
  });
  const out: DraftExercise = { ...step, sets, recoveryPer: RecoveryPer.Step, recovery: null };
  return renamed(replaceStep(draft, series.id, left, out), [...names]);
}

/** `draft` with what was typed and chosen for each set kept under its new name. */
function renamed(draft: RoutineDraft, names: readonly [string, string][]): RoutineDraft {
  const rename = <Value>(kept: Readonly<Record<string, Value>>) =>
    Object.fromEntries(
      Object.entries(kept).map(([name, value]) => {
        const found = names.find(([was]) => isOf(name, was));
        return [found ? found[1] + name.slice(found[0].length) : name, value];
      }),
    );
  return { ...draft, unusable: rename(draft.unusable), aims: rename(draft.aims) };
}

/** The recovery between rounds, or none once it has neither a time nor a note. */
export const changeRoundRecovery = (series: DraftSeries, change: RecoveryChange): DraftSeries => ({
  ...series,
  recovery: changedRecovery(series.recovery, change),
});

/** Gives the round `id` of an exercise what is in its first, text that can't be used included. */
export const sameAsFirst =
  (exerciseId: string, id: string) =>
  (draft: RoutineDraft): RoutineDraft => {
    const first = roundId(exerciseId, 0);
    const targets = exerciseAt(draft, exerciseId)?.sets[0]?.targets;
    if (targets === undefined) return draft;
    const next = inStep(exerciseId, (step) => changeTargets(step, id, () => targets))(draft);
    const copied = <Value>(kept: Readonly<Record<string, Value>>) =>
      Object.fromEntries(
        Object.entries(kept).flatMap(([name, value]) => {
          if (isOf(name, id)) return [];
          const isFirst = isOf(name, first);
          return isFirst
            ? [
                [name, value],
                [id + name.slice(first.length), value],
              ]
            : [[name, value]];
        }),
      );
    return { ...next, unusable: copied(next.unusable), aims: copied(next.aims) };
  };

/** Whether a kept name is of the set `id` or a field of it. */
const isOf = (name: string, id: string) => name === id || name.startsWith(`${id}.`);
