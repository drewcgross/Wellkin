import {
  type AdoptedMeaning,
  exercisesIn,
  RecoveryPer,
  SetKind,
  StepKind,
} from "../../../routine/routine-document.ts";
import { TARGET_FIELDS } from "../../../routine/targets.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import type {
  DraftExercise,
  DraftMember,
  DraftSeries,
  DraftSeriesExercise,
  DraftStep,
  DraftSupporting,
  DraftTargets,
} from "./draft-steps.ts";
import { setsAsRounds } from "./series-rounds.ts";
import {
  besideStep,
  changeBeside,
  findStep,
  replaceStep,
  seriesHolding,
  seriesIn,
} from "./step-places.ts";

// What the editor does to a routine's steps, of whatever kind. Each takes a draft and gives back
// a new one; an id that isn't there changes nothing.

/** An exercise as the editor last read it: what a new step for it adopts, and which version. */
export interface AdoptedExercise extends AdoptedMeaning {
  id: string;
  version: number;
}

/** Where an exercise is added: at the end, straight after a step, or at the end of a series. */
export type Destination =
  | { kind: "end" }
  | { kind: "after"; stepId: string }
  | { kind: "series"; seriesId: string };

export const END: Destination = { kind: "end" };

const NEW_SETS = 3;

/** What `exercise` means now, for a step to adopt. */
export const meaningOf = ({
  performanceFields,
  laterality,
  loadBasis,
  distanceScale,
}: AdoptedExercise): AdoptedMeaning => ({
  performanceFields,
  laterality,
  loadBasis,
  distanceScale,
});

const isStrength = ({ performanceFields }: AdoptedExercise) =>
  !performanceFields.includes("duration") && !performanceFields.includes("distance");

/** Adds a step for `exercise` at `to`: three sets with no targets, or one effort for cardio. */
export function addExercise(
  draft: RoutineDraft,
  exercise: AdoptedExercise,
  to: Destination,
  nextId: () => string,
): { draft: RoutineDraft; id: string } {
  const step: DraftExercise = {
    id: nextId(),
    kind: StepKind.Exercise,
    exerciseId: exercise.id,
    meaning: meaningOf(exercise),
    sets: Array.from({ length: isStrength(exercise) ? NEW_SETS : 1 }, () => ({
      id: nextId(),
      kind: SetKind.Working,
      targets: {},
      recovery: null,
      note: null,
    })),
    recoveryPer: RecoveryPer.Step,
    recovery: null,
    note: null,
  };
  return {
    id: step.id,
    draft: {
      ...insertExercise(draft, step, to),
      versions: { ...draft.versions, [step.id]: exercise.version },
    },
  };
}

function insertExercise(draft: RoutineDraft, step: DraftExercise, to: Destination): RoutineDraft {
  const series = seriesAt(draft, to);
  if (series !== undefined) {
    const after = to.kind === "after" ? series.steps.findIndex(({ id }) => id === to.stepId) : -1;
    const at = after < 0 ? series.steps.length : after + 1;
    // A new exercise has nothing filled in, so every round is the same.
    const steps = series.steps.toSpliced(at, 0, setsAsRounds(step));
    return replaceStep(draft, series.id, { ...series, steps });
  }
  const at = to.kind === "after" ? draft.steps.findIndex(({ id }) => id === to.stepId) : -1;
  return {
    ...draft,
    steps: at < 0 ? [...draft.steps, step] : draft.steps.toSpliced(at + 1, 0, step),
  };
}

/** The series an exercise added at `to` goes into, if any. */
export const seriesAt = (draft: RoutineDraft, to: Destination): DraftSeries | undefined =>
  to.kind === "series"
    ? seriesIn(draft).find(({ id }) => id === to.seriesId)
    : to.kind === "after"
      ? seriesHolding(draft, to.stepId)
      : undefined;

/** Adds an empty warm-up, cooldown, rest or instruction at the end. */
export function addSupporting(
  draft: RoutineDraft,
  kind: DraftSupporting["kind"],
  nextId: () => string,
): { draft: RoutineDraft; id: string } {
  const id = nextId();
  const step: DraftSupporting =
    kind === StepKind.Instruction ? { id, kind, text: null } : { id, kind, time: null, note: null };
  return { id, draft: { ...draft, steps: [...draft.steps, step] } };
}

/** Whether the step `id` can move `by` one place, within its series if it is in one. */
export function canMoveStep(draft: RoutineDraft, id: string, by: -1 | 1): boolean {
  const steps = besideStep(draft, id);
  const at = steps.findIndex((step) => step.id === id);
  return at >= 0 && steps[at + by] !== undefined;
}

/** Moves the step `id` up (-1) or down (1) one place, never out of its series. */
export function moveStep(draft: RoutineDraft, id: string, by: -1 | 1): RoutineDraft {
  if (!canMoveStep(draft, id, by)) return draft;
  return changeBeside(draft, id, (steps) => {
    const at = steps.findIndex((step) => step.id === id);
    return steps.toSpliced(at, 1).toSpliced(at + by, 0, ...steps.slice(at, at + 1));
  });
}

export const removeStep = (draft: RoutineDraft, id: string): RoutineDraft =>
  changeBeside(draft, id, (steps) => steps.filter((step) => step.id !== id));

/** `targets` on fields in `recorded` only; a pace is recorded with a distance. */
const targetsWithin = (targets: DraftTargets, recorded: readonly string[]): DraftTargets =>
  Object.fromEntries(
    TARGET_FIELDS.filter((field) => recorded.includes(field === "pace" ? "distance" : field))
      .filter((field) => targets[field] !== undefined)
      .map((field) => [field, targets[field]]),
  );

/** `member` with what its exercise means now; a target that no longer records is left out. */
function memberWith(member: DraftSeriesExercise, meaning: AdoptedMeaning): DraftSeriesExercise {
  const within = (targets: DraftTargets) => targetsWithin(targets, meaning.performanceFields);
  const { prescription } = member;
  return {
    ...member,
    meaning,
    prescription:
      "rounds" in prescription
        ? { ...prescription, rounds: prescription.rounds.map(within) }
        : { ...prescription, targets: within(prescription.targets) },
  };
}

/** `step` with what its exercise means now; a target that no longer records is left out. */
const stepWith = (step: DraftExercise, meaning: AdoptedMeaning): DraftExercise => ({
  ...step,
  meaning,
  sets: step.sets.map((set) => ({
    ...set,
    targets: targetsWithin(set.targets, meaning.performanceFields),
  })),
});

/** Takes `exercise` as it is now into the steps that aren't saved yet; the saved keep theirs. */
export function adoptCurrent(draft: RoutineDraft, exercise: AdoptedExercise): RoutineDraft {
  const versions = { ...draft.versions };
  const meaning = meaningOf(exercise);
  const adopts = (step: { id: string; exerciseId: string }) => {
    if (step.exerciseId !== exercise.id || versions[step.id] === undefined) return false;
    versions[step.id] = exercise.version;
    return true;
  };
  const steps = draft.steps.map((step): DraftStep => {
    if (step.kind === StepKind.Exercise) return adopts(step) ? stepWith(step, meaning) : step;
    if (step.kind !== StepKind.Series) return step;
    const members = step.steps.map((member) =>
      member.kind === StepKind.Exercise && adopts(member) ? memberWith(member, meaning) : member,
    );
    return members.some((member, index) => member !== step.steps[index])
      ? { ...step, steps: members }
      : step;
  });
  return { ...draft, steps, versions };
}

/**
 * Puts a copy of the step `id` after it. A copy is a new step, so its exercises are adopted as
 * they are now (`current`, by exercise id), and a target one no longer records is left out.
 */
export function duplicateStep(
  draft: RoutineDraft,
  id: string,
  current: ReadonlyMap<string, AdoptedExercise>,
  nextId: () => string,
): { draft: RoutineDraft; id: string } | null {
  const versions: Record<string, number> = {};
  const adopt = (exerciseId: string, stepId: string) => {
    const exercise = current.get(exerciseId);
    if (exercise === undefined) throw new Error("Duplicating a step needs its exercises");
    versions[stepId] = exercise.version;
    return meaningOf(exercise);
  };
  const copyMember = (member: DraftMember): DraftMember => {
    const copyId = nextId();
    if (member.kind !== StepKind.Exercise) return { ...member, id: copyId };
    return memberWith({ ...member, id: copyId }, adopt(member.exerciseId, copyId));
  };
  const copyStep = (step: DraftStep): DraftStep => {
    const copyId = nextId();
    if (step.kind === StepKind.Series) {
      return { ...step, id: copyId, steps: step.steps.map(copyMember) };
    }
    if (step.kind !== StepKind.Exercise) return { ...step, id: copyId };
    const copied = {
      ...step,
      id: copyId,
      sets: step.sets.map((set) => ({ ...set, id: nextId() })),
    };
    return stepWith(copied, adopt(step.exerciseId, copyId));
  };
  const inserted = copyAfter(draft, id, { copyStep, copyMember });
  if (inserted === null) return null;
  const aim = draft.aims[id];
  return {
    id: inserted.id,
    draft: {
      ...inserted.draft,
      versions: { ...draft.versions, ...versions },
      aims: aim === undefined ? draft.aims : { ...draft.aims, [inserted.id]: aim },
    },
  };
}

/** Puts a copy of the step `id` after it, made as a step or as one in a series. */
function copyAfter(
  draft: RoutineDraft,
  id: string,
  {
    copyStep,
    copyMember,
  }: { copyStep: (step: DraftStep) => DraftStep; copyMember: (step: DraftMember) => DraftMember },
): { draft: RoutineDraft; id: string } | null {
  const series = seriesHolding(draft, id);
  if (series !== undefined) {
    const at = series.steps.findIndex((member) => member.id === id);
    const copies = series.steps.slice(at, at + 1).map(copyMember);
    const steps = series.steps.toSpliced(at + 1, 0, ...copies);
    return { id: copies[0]?.id ?? id, draft: replaceStep(draft, series.id, { ...series, steps }) };
  }
  const step = draft.steps.find((each) => each.id === id);
  if (step === undefined) return null;
  const copy = copyStep(step);
  return { id: copy.id, draft: replaceStep(draft, id, step, copy) };
}

/** The exercises the step `id` uses, each once: what copying it needs. */
export function exercisesOfStep(draft: RoutineDraft, id: string): string[] {
  const step = findStep(draft, id);
  if (step === undefined) return [];
  const used =
    step.kind === StepKind.Series
      ? exercisesIn([step])
      : step.kind === StepKind.Exercise
        ? [step]
        : [];
  return [...new Set(used.map(({ exerciseId }) => exerciseId))];
}
