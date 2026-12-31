import { createContext, use } from "react";
import type { RoutineRule } from "../../../routine/routine-rules.ts";
import type { TrainingText } from "../../training-text.ts";
import type { StepView } from "../step-view.ts";
import type { useEditorWidth } from "../use-narrow-page.ts";
import type { DraftStep } from "./draft-steps.ts";
import type { RoutineDraft } from "./routine-draft.ts";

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
  /** What to call a step: its exercise's name, or its kind's. */
  nameOf: (step: DraftStep) => string;
  /** Copies a step, with its exercises as they are now. */
  duplicate: (step: DraftStep) => void;
  /** Opens the library to add after a step. */
  addAfter: (stepId: string) => void;
  /** Moves focus to a field, by name, or to a step once what was just changed shows. */
  focusNext: (target: string) => void;
}

export const EditorContext = createContext<Editor | null>(null);

export function useEditor(): Editor {
  const editor = use(EditorContext);
  if (editor === null) throw new Error("Used outside the routine editor");
  return editor;
}
