import { createContext, use } from "react";
import type { RoutineRule } from "../../../routine/routine-rules.ts";
import type { TrainingText } from "../../training-text.ts";
import type { StepView } from "../step-view.ts";
import type { useEditorWidth } from "../use-narrow-page.ts";
import type { TargetContext } from "../target-text.ts";
import type { DraftAny, DraftExercise } from "./draft-steps.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { seriesHolding } from "./step-places.ts";

type Change = (draft: RoutineDraft) => RoutineDraft;

/** What every part of the routine editor works on. */
export interface Editor {
  draft: RoutineDraft;
  /** The rules its values break, by field. */
  broken: ReadonlyMap<string, RoutineRule>;
  /** Counts the times the draft was replaced from outside its fields: a time field's key. */
  generation: number;
  /** The step last added, moved or duplicated, marked until the next change. */
  marked: string | null;
  width: ReturnType<typeof useEditorWidth>;
  view: StepView;
  /** An id for a new step or set. */
  nextId: () => string;
  change: (change: Change) => void;
  /** Adds, removes or moves something, which Undo offers back as `done`. */
  changeUndoably: (change: Change, done: { done: TrainingText; stepId?: string | null }) => void;
  /** The exercise steps whose sets are open one by one. */
  openSteps: ReadonlySet<string>;
  setOpen: (stepId: string, open: boolean) => void;
  /** The notes, by field, the user asked to write; one emptied stays among them. */
  openNotes: ReadonlySet<string>;
  openNote: (field: string) => void;
  /** What to call a step: its exercise's name, or its kind's. */
  nameOf: (step: DraftAny) => string;
  /** Copies a step, with its exercises as it has them. */
  duplicate: (step: DraftAny) => void;
  /** Opens the library to add after a step. */
  addAfter: (stepId: string) => void;
  /** Opens the library to add at the end of a series. */
  addToSeries: (seriesId: string) => void;
  /** Opens the library to replace a step's exercise from. */
  replace: (stepId: string) => void;
  /** Opens what changed in a step's exercise since the step was written. */
  review: (stepId: string) => void;
  /** The series exercises are added to now, whether or not the library is open. */
  addingTo: string | null;
  isLibraryOpen: boolean;
  /** Moves focus to a field, by name, or to a step once what was just changed shows. */
  focusNext: (target: string) => void;
}

export const EditorContext = createContext<Editor | null>(null);

export function useEditor(): Editor {
  const editor = use(EditorContext);
  if (editor === null) throw new Error("Used outside the routine editor");
  return editor;
}

/** What an exercise's targets are read and shown with, where it stands. */
export const contextOf = ({ view, draft }: Editor, step: DraftExercise): TargetContext =>
  view.contextOf(step, isInSeries(draft, step));

export const isInSeries = (draft: RoutineDraft, { id }: Pick<DraftExercise, "id">): boolean =>
  seriesHolding(draft, id) !== undefined;
