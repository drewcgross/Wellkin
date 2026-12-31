import { keepsMeaning } from "../../../routine/changed-meaning.ts";
import { exercisesIn } from "../../../routine/routine-document.ts";
import { isRecorded, TARGET_FIELDS, type TargetField } from "../../../routine/targets.ts";
import type { DraftExercise, DraftTargets } from "./draft-steps.ts";
import { exerciseAt, inStep } from "./editor-state.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { type AdoptedExercise, meaningOf } from "./step-operations.ts";
import { targetFieldName, withoutLostFields } from "./unusable-text.ts";

// A step gets another exercise, or its own as the library has it now. Either way it adopts what
// the exercise means now, and what no longer fits that goes.

/**
 * Whether a target of `field` stays when `step` takes `exercise`. The numbers typed for the same
 * exercise stay while it records them, for the user to check; another exercise's have to mean
 * the same.
 */
const stays = (field: TargetField, step: DraftExercise, exercise: AdoptedExercise): boolean =>
  step.exerciseId === exercise.id
    ? isRecorded(field, exercise.performanceFields)
    : keepsMeaning(field, step.meaning, exercise);

/** `draft` with `exercise`, as it is now, in the step `stepId`, in a series or not. */
export function takeExercise(
  draft: RoutineDraft,
  stepId: string,
  exercise: AdoptedExercise,
): RoutineDraft {
  const step = exerciseAt(draft, stepId);
  if (step === undefined) return draft;
  const kept = TARGET_FIELDS.filter((field) => stays(field, step, exercise));
  const gone = new Set(
    TARGET_FIELDS.filter((field) => !kept.includes(field)).flatMap((field) =>
      step.sets.map(({ id }) => targetFieldName(id, field)),
    ),
  );
  const targetsKept = (targets: DraftTargets): DraftTargets =>
    Object.fromEntries(
      kept.filter((field) => targets[field] !== undefined).map((field) => [field, targets[field]]),
    );
  const taken = inStep(stepId, (was) => ({
    ...was,
    exerciseId: exercise.id,
    meaning: meaningOf(exercise),
    sets: was.sets.map((set) => ({ ...set, targets: targetsKept(set.targets) })),
  }))(draft);
  return {
    ...taken,
    unusable: Object.fromEntries(
      Object.entries(draft.unusable).filter(([field]) => !gone.has(field)),
    ),
    versions: { ...draft.versions, [stepId]: exercise.version },
  };
}

/** What a step's sets or rounds say of one field: their targets, or text as it was typed. */
export interface StatedValues {
  field: TargetField;
  values: (DraftTargets | string)[];
}

/**
 * The values typed in the step `stepId` that taking `exercise` would remove, and those it would
 * keep though they count something else then.
 */
export function valuesAtStake(
  draft: RoutineDraft,
  stepId: string,
  exercise: AdoptedExercise,
): { removed: StatedValues[]; changed: StatedValues[] } {
  const step = exerciseAt(draft, stepId);
  if (step === undefined) return { removed: [], changed: [] };
  const taken = withoutLostFields(takeExercise(draft, stepId, exercise));
  const now = exerciseAt(taken, stepId);
  const stated = (isListed: (field: TargetField, isKept: boolean) => boolean) =>
    TARGET_FIELDS.flatMap((field): StatedValues[] => {
      const values = step.sets.flatMap(({ id, targets }, index) => {
        const name = targetFieldName(id, field);
        const value = draft.unusable[name] ?? (targets[field] === undefined ? null : targets);
        if (value === null) return [];
        const isKept =
          taken.unusable[name] !== undefined || now?.sets[index]?.targets[field] !== undefined;
        return isListed(field, isKept) ? [value] : [];
      });
      return values.length === 0 ? [] : [{ field, values }];
    });
  return {
    removed: stated((_, isKept) => !isKept),
    changed: stated((field, isKept) => isKept && !keepsMeaning(field, step.meaning, exercise)),
  };
}

/**
 * Takes `exercise` as it is now into the steps that aren't saved yet, but for one with values it
 * would remove or change: that waits for its author, as the saved do.
 */
export function adoptCurrent(draft: RoutineDraft, exercise: AdoptedExercise): RoutineDraft {
  const added = exercisesIn(draft.steps).filter(
    ({ id, exerciseId }) => exerciseId === exercise.id && draft.versions[id] !== undefined,
  );
  return added.reduce((was, { id }) => {
    const { removed, changed } = valuesAtStake(was, id, exercise);
    return removed.length + changed.length > 0 ? was : takeExercise(was, id, exercise);
  }, draft);
}

/** Whether a step that isn't saved yet still has `exercise` as it was. */
export const isLeftToReview = (draft: RoutineDraft, exercise: AdoptedExercise): boolean =>
  exercisesIn(draft.steps).some(
    ({ id, exerciseId }) =>
      exerciseId === exercise.id && ![undefined, exercise.version].includes(draft.versions[id]),
  );
