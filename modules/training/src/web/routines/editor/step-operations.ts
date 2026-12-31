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
  DraftStep,
  DraftSupporting,
  DraftTargets,
} from "./draft-steps.ts";

// What the editor does to a routine's steps, of whatever kind. Each takes a draft and gives back
// a new one; an id that isn't there changes nothing.

/** An exercise as the editor last read it: what a new step for it adopts, and which version. */
export interface AdoptedExercise extends AdoptedMeaning {
  id: string;
  version: number;
}

/** Where an exercise is added: at the end, or straight after a step. */
export type Destination = { kind: "end" } | { kind: "after"; stepId: string };

type SeriesExercise = Extract<DraftMember, { kind: typeof StepKind.Exercise }>;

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
  const at = to.kind === "after" ? draft.steps.findIndex(({ id }) => id === to.stepId) : -1;
  return {
    id: step.id,
    draft: {
      ...draft,
      steps: at < 0 ? [...draft.steps, step] : draft.steps.toSpliced(at + 1, 0, step),
      versions: { ...draft.versions, [step.id]: exercise.version },
    },
  };
}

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

/** Whether the step `id` can move `by` one place. */
export function canMoveStep({ steps }: RoutineDraft, id: string, by: -1 | 1): boolean {
  const at = steps.findIndex((step) => step.id === id);
  return at >= 0 && steps[at + by] !== undefined;
}

/** Moves the step `id` up (-1) or down (1) one place. */
export function moveStep(draft: RoutineDraft, id: string, by: -1 | 1): RoutineDraft {
  const at = draft.steps.findIndex((each) => each.id === id);
  const step = draft.steps[at];
  if (step === undefined || !canMoveStep(draft, id, by)) return draft;
  return { ...draft, steps: draft.steps.toSpliced(at, 1).toSpliced(at + by, 0, step) };
}

export const removeStep = (draft: RoutineDraft, id: string): RoutineDraft => ({
  ...draft,
  steps: draft.steps.filter((step) => step.id !== id),
});

/** `targets` on fields in `recorded` only; a pace is recorded with a distance. */
const targetsWithin = (targets: DraftTargets, recorded: readonly string[]): DraftTargets =>
  Object.fromEntries(
    TARGET_FIELDS.filter((field) => recorded.includes(field === "pace" ? "distance" : field))
      .filter((field) => targets[field] !== undefined)
      .map((field) => [field, targets[field]]),
  );

/** `member` with what its exercise means now; a target that no longer records is left out. */
function memberWith(member: SeriesExercise, meaning: AdoptedMeaning): SeriesExercise {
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
  const at = draft.steps.findIndex((step) => step.id === id);
  const step = draft.steps[at];
  if (step === undefined) return null;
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
  const copyStep = (): DraftStep => {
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
  const copy = copyStep();
  const aim = draft.aims[id];
  return {
    id: copy.id,
    draft: {
      ...draft,
      steps: draft.steps.toSpliced(at + 1, 0, copy),
      versions: { ...draft.versions, ...versions },
      aims: aim === undefined ? draft.aims : { ...draft.aims, [copy.id]: aim },
    },
  };
}

/** The exercises the step `id` uses, each once: what copying it needs. */
export const exercisesOfStep = ({ steps }: RoutineDraft, id: string): string[] => [
  ...new Set(exercisesIn(steps.filter((step) => step.id === id)).map((step) => step.exerciseId)),
];
