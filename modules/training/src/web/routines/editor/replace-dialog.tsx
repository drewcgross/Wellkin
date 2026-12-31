import { Button, Dialog, useText } from "@wellkin/core/web";
import { isRecorded } from "../../../routine/targets.ts";
import { useTrainingText } from "../../training-text.ts";
import { contextOf, useEditor } from "./editor-context.ts";
import { exerciseAt } from "./editor-state.ts";
import { StatedTargets } from "./stated-targets.tsx";
import { valuesAtStake } from "./step-exercise.ts";
import type { AdoptedExercise } from "./step-operations.ts";

/** Says which targets replacing a step's exercise removes, before it does. */
export function ReplaceDialog({
  stepId,
  exercise,
  onReplace,
  onCancel,
}: {
  stepId: string;
  /** What replaces it. */
  exercise: AdoptedExercise & { name: string };
  onReplace: () => void;
  onCancel: () => void;
}) {
  const say = useTrainingText();
  const text = useText();
  const editor = useEditor();
  const step = exerciseAt(editor.draft, stepId);
  if (step === undefined) return null;
  const { name } = exercise;
  const { removed } = valuesAtStake(editor.draft, stepId, exercise);
  const why = [
    {
      key: "modules.training.routines.libraryChange.replaceWith.notRecorded",
      targets: removed.filter(({ field }) => !isRecorded(field, exercise.performanceFields)),
    },
    {
      key: "modules.training.routines.libraryChange.replaceWith.removed",
      targets: removed.filter(({ field }) => isRecorded(field, exercise.performanceFields)),
    },
  ] as const;
  return (
    <Dialog
      title={say({
        key: "modules.training.routines.libraryChange.replaceWith.title",
        values: { name },
      })}
      onClose={onCancel}
    >
      {why.map(
        ({ key, targets }) =>
          targets.length > 0 && (
            <div key={key} className="flex flex-col gap-2">
              <p>{say({ key, values: { name } })}</p>
              <StatedTargets targets={targets} context={contextOf(editor, step)} />
            </div>
          ),
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>
          {text({ key: "core.actions.cancel" })}
        </Button>
        <Button onClick={onReplace}>
          {say({ key: "modules.training.routines.libraryChange.replace" })}
        </Button>
      </div>
    </Dialog>
  );
}
