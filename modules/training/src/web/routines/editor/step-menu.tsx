import { offered } from "./offered.ts";
import { ActionMenu } from "@wellkin/core/web";
import { ExerciseState } from "../../../routine/exercise-state.ts";
import type { DraftStep } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { ADD_EXERCISE } from "./field-anchor.ts";
import { canMoveStep, exercisesOfStep, moveStep, removeStep } from "./step-operations.ts";

/** What can be done to a step of any kind, a move or a copy it can't make left out. */
export function StepMenu({ step }: { step: DraftStep }) {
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
