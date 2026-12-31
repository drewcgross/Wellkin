import { ActionMenu, type ActionMenuItem } from "@wellkin/core/web";
import { StepKind } from "../../../routine/routine-document.ts";
import { ExerciseState } from "../../../routine/exercise-state.ts";
import { customizeSets } from "./customize-sets.ts";
import type { DraftExercise, DraftStep } from "./draft-steps.ts";
import { type Editor, useEditor } from "./editor-context.ts";
import { ADD_EXERCISE } from "./field-anchor.ts";
import { goByOf } from "./go-by.tsx";
import { offered } from "./offered.ts";
import { FIELD_OF } from "./set-aim.ts";
import { isOneEffort } from "./shared-sets.tsx";
import { canMoveStep, exercisesOfStep, moveStep, removeStep } from "./step-operations.ts";
import { aimAt } from "./target-fields.tsx";
import { areSetsOwn, targetFieldName } from "./unusable-text.ts";

/** What can be done to a step of any kind, a move or a copy it can't make left out. */
export function StepMenu({
  step,
  onAddNote,
}: {
  step: DraftStep;
  /** Opens a note on the step, where nothing else on it does. */
  onAddNote?: (() => void) | undefined;
}) {
  const editor = useEditor();
  const { draft, view } = editor;
  const name = editor.nameOf(step);
  const at = draft.steps.findIndex(({ id }) => id === step.id);
  const isCopied = exercisesOfStep(draft, step.id).every(
    (id) => view.exerciseOf(id)?.state === ExerciseState.Current,
  );
  const move = (by: -1 | 1, done: "movedUp" | "movedDown") =>
    editor.changeUndoably((current) => moveStep(current, step.id, by), {
      done: { key: `modules.training.routines.editor.done.${done}`, values: { name } },
      stepId: step.id,
    });
  return (
    <ActionMenu
      label={{ key: "modules.training.routines.editor.actionsFor", values: { name } }}
      items={[
        ...(step.kind === StepKind.Exercise ? effortItems(editor, step) : []),
        ...offered(
          onAddNote !== undefined,
          { key: "modules.training.routines.editor.addNote" },
          () => onAddNote?.(),
          { movesFocus: true },
        ),
        ...offered(
          canMoveStep(draft, step.id, -1),
          { key: "modules.training.routines.editor.moveUp" },
          () => move(-1, "movedUp"),
        ),
        ...offered(
          canMoveStep(draft, step.id, 1),
          { key: "modules.training.routines.editor.moveDown" },
          () => move(1, "movedDown"),
        ),
        ...offered(
          true,
          { key: "modules.training.routines.editor.addAfter" },
          () => editor.addAfter(step.id),
          { movesFocus: true },
        ),
        ...offered(isCopied, { key: "modules.training.routines.editor.duplicate" }, () =>
          editor.duplicate(step),
        ),
        ...offered(
          true,
          { key: "modules.training.routines.editor.remove" },
          () => {
            editor.changeUndoably((current) => removeStep(current, step.id), {
              done: { key: "modules.training.routines.editor.done.removed", values: { name } },
            });
            const next = draft.steps[at + 1] ?? draft.steps[at - 1];
            editor.focusNext(next?.id ?? ADD_EXERCISE);
          },
          { destructive: true, movesFocus: true },
        ),
      ]}
    />
  );
}

/** What can be done to sets edited together that the step has no button for. */
function effortItems(editor: Editor, step: DraftExercise): ActionMenuItem[] {
  const [first] = step.sets;
  if (!first || editor.openSteps.has(step.id) || areSetsOwn(step, editor.draft.unusable)) return [];
  const goBy = goByOf(editor, step);
  return [
    ...(goBy === null || goBy.isEmpty
      ? []
      : offered(
          true,
          { key: `modules.training.routines.editor.aimAt.${goBy.other}` },
          () => {
            aimAt(editor, { step, set: first, every: true }, goBy.other);
            editor.focusNext(targetFieldName(first.id, FIELD_OF[goBy.other]));
          },
          { movesFocus: true },
        )),
    ...offered(
      isOneEffort(step),
      { key: "modules.training.routines.editor.customize" },
      () => customizeSets(editor, step),
      { movesFocus: true },
    ),
  ];
}
