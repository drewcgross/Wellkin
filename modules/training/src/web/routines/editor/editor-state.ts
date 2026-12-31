import { StepKind } from "../../../routine/routine-document.ts";
import { type RoutineDraft, sameDraft } from "./routine-draft.ts";
import { withoutLostFields } from "./unusable-text.ts";
import type { DraftAny, DraftExercise, DraftSeries, DraftSupporting } from "./draft-steps.ts";
import { roundsAsSets, setsAsRounds } from "./series-rounds.ts";
import {
  besideStep,
  changeBeside,
  everyStep,
  findStep,
  replaceStep,
  seriesHolding,
  seriesIn,
} from "./step-places.ts";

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
  const [before, now] = [everyStep(undo.before.steps), everyStep(draft.steps)];
  const was = new Map(before.map((step) => [step.id, step]));
  const removed = before.find(({ id }) => !now.some((step) => step.id === id));
  if (removed) return removed.id;
  if (undo.stepId !== null && was.has(undo.stepId)) return undo.stepId;
  // A change in a series changes the series too: the step in it is the one meant.
  const changed = now.filter((step) => was.get(step.id) !== step);
  const step = changed.find(({ id }) => !was.has(id)) ?? changed.at(-1);
  if (step === undefined || was.has(step.id)) return step?.id ?? null;
  const beside = besideStep(draft, step.id);
  const at = beside.indexOf(step);
  return (beside[at - 1] ?? beside[at + 1] ?? seriesHolding(draft, step.id))?.id ?? null;
}

/** Drops every change since the last save. */
export const discarded = <Done>(state: EditorState<Done>): EditorState<Done> => ({
  ...state,
  draft: state.saved,
  undo: null,
  generation: state.generation + 1,
});

const replacing =
  <Step extends DraftAny>(step: Step, next: Step) =>
  <Each extends DraftAny>(steps: readonly Each[]): Each[] =>
    steps.map((each) => (each.id === step.id ? { ...each, ...next } : each));

/**
 * A change to the exercise `id`; nothing when there is none. One in a series is changed as a
 * step whose sets are its rounds.
 */
export const inStep =
  (id: string, change: (step: DraftExercise) => DraftExercise): Change =>
  (draft) => {
    const step = exerciseAt(draft, id);
    if (step === undefined) return draft;
    const next = change(step);
    if (next === step) return draft;
    const series = seriesHolding(draft, id);
    if (series === undefined) return replaceStep(draft, id, next);
    const steps = series.steps.map((each) => (each.id === id ? setsAsRounds(next) : each));
    return replaceStep(draft, id, { ...series, steps });
  };

/** The exercise `id` as a step, whose sets are its rounds where it is in a series. */
export function exerciseAt(
  draft: Pick<RoutineDraft, "steps">,
  id: string,
): DraftExercise | undefined {
  const step = findStep(draft, id);
  if (step?.kind !== StepKind.Exercise) return undefined;
  if ("sets" in step) return step;
  return roundsAsSets(step, seriesHolding(draft, id)?.rounds ?? 1);
}

/** A change to the warm-up, cooldown, rest or instruction `id`, in a series or not. */
export const inSupportingStep =
  (id: string, change: (step: DraftSupporting) => DraftSupporting): Change =>
  (draft) => {
    const step = findStep(draft, id);
    if (step === undefined || !isSupporting(step)) return draft;
    const next = change(step);
    return next === step ? draft : changeBeside(draft, id, replacing(step, next));
  };

const isSupporting = (step: DraftAny): step is DraftSupporting =>
  step.kind !== StepKind.Exercise && step.kind !== StepKind.Series;

/** A change to the series `id`; nothing when there is none. */
export const inSeries =
  (id: string, change: (series: DraftSeries) => DraftSeries): Change =>
  (draft) => {
    const series = seriesIn(draft).find((each) => each.id === id);
    if (series === undefined) return draft;
    const next = change(series);
    return next === series ? draft : replaceStep(draft, id, next);
  };
