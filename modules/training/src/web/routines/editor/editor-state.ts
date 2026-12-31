import { StepKind } from "../../../routine/routine-document.ts";
import { type RoutineDraft, sameDraft } from "./routine-draft.ts";
import { withoutLostFields } from "./unusable-text.ts";
import type { DraftExercise, DraftStep, DraftSupporting } from "./draft-steps.ts";

// What the editor remembers of a routine while it is edited: what is saved, the draft, and the
// one change Undo takes back. Each function gives back a new state.

/** A step or set just added, removed or moved: `Done` says so, for the save bar to show. */
interface Undoable<Done> {
  done: Done;
  before: RoutineDraft;
  /** The step it was done to, marked until the next change; none once it is removed. */
  stepId: string | null;
}

export interface EditorState<Done> {
  saved: RoutineDraft;
  draft: RoutineDraft;
  undo: Undoable<Done> | null;
  /**
   * Counts the times the draft was replaced from outside its fields. A field is keyed by it, so
   * one that holds text of its own starts again from the draft, exactly as it was then.
   */
  generation: number;
}

export const opened = <Done>(saved: RoutineDraft, draft = saved): EditorState<Done> => ({
  saved,
  draft,
  undo: null,
  generation: 0,
});

export const isDirty = <Done>({ saved, draft }: EditorState<Done>): boolean =>
  !sameDraft(saved, draft);

type Change = (draft: RoutineDraft) => RoutineDraft;

/** A change Undo doesn't take back, such as a value typed: it ends the Undo on offer. */
export const edit = <Done>(state: EditorState<Done>, change: Change): EditorState<Done> => {
  const draft = change(state.draft);
  return draft === state.draft ? state : { ...state, draft: withoutLostFields(draft), undo: null };
};

/** Adds, removes or moves a step or set, which Undo can take back until the next change. */
export const editUndoably = <Done>(
  state: EditorState<Done>,
  change: Change,
  { done, stepId = null }: { done: Done; stepId?: string | null },
): EditorState<Done> => {
  const draft = change(state.draft);
  return draft === state.draft
    ? state
    : { ...state, draft: withoutLostFields(draft), undo: { done, before: state.draft, stepId } };
};

/** Takes the last add, removal or move back, along with any text it took with it. */
export const undoLast = <Done>(state: EditorState<Done>): EditorState<Done> =>
  state.undo === null
    ? state
    : { ...state, draft: state.undo.before, undo: null, generation: state.generation + 1 };

/** The step the last change was made to, for Undo to go to: the one before it if Undo removes it. */
export function stepToUndo<Done>({ draft, undo }: EditorState<Done>): string | null {
  if (undo === null) return null;
  const was = new Map(undo.before.steps.map((step) => [step.id, step]));
  const removed = undo.before.steps.find(({ id }) => !draft.steps.some((step) => step.id === id));
  if (removed) return removed.id;
  if (undo.stepId !== null && was.has(undo.stepId)) return undo.stepId;
  const changed = draft.steps.findIndex((step) => was.get(step.id) !== step);
  const step = draft.steps[changed];
  if (step === undefined || was.has(step.id)) return step?.id ?? null;
  return (draft.steps[changed - 1] ?? draft.steps[changed + 1])?.id ?? null;
}

/** Drops every change since the last save. */
export const discarded = <Done>(state: EditorState<Done>): EditorState<Done> => ({
  ...state,
  draft: state.saved,
  undo: null,
  generation: state.generation + 1,
});

const isExercise = (step: DraftStep): step is DraftExercise => step.kind === StepKind.Exercise;
const isSupporting = (step: DraftStep): step is DraftSupporting =>
  step.kind !== StepKind.Exercise && step.kind !== StepKind.Series;

const inStepOf =
  <Step extends DraftStep>(isOne: (step: DraftStep) => step is Step) =>
  (id: string, change: (step: Step) => Step): Change =>
  (draft) => {
    const step = draft.steps.find((each) => each.id === id);
    if (step === undefined || !isOne(step)) return draft;
    const next = change(step);
    return next === step
      ? draft
      : { ...draft, steps: draft.steps.map((each) => (each === step ? next : each)) };
  };

/** A change to the exercise step `id`; nothing when there is none. */
export const inStep = inStepOf(isExercise);

/** A change to the warm-up, cooldown, rest or instruction `id`; nothing when there is none. */
export const inSupportingStep = inStepOf(isSupporting);
