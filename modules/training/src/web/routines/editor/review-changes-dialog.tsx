import { Button, Dialog, useText } from "@wellkin/core/web";
import { useId } from "react";
import type { MeaningChanges } from "../../../routine/changed-meaning.ts";
import type { AdoptedMeaning } from "../../../routine/routine-document.ts";
import { performanceFieldOf } from "../../../vocabulary/performance-fields.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { listOf } from "../activities-text.ts";
import { contextOf, useEditor } from "./editor-context.ts";
import { exerciseAt } from "./editor-state.ts";
import { StatedTargets } from "./stated-targets.tsx";
import { takeExercise, valuesAtStake } from "./step-exercise.ts";
import { newsOf } from "./step-news.ts";

type Say = ReturnType<typeof useTrainingText>;

/** What each attribute that can change means, in the words its exercise's page uses. */
const ATTRIBUTES = [
  {
    label: { key: "modules.training.detail.records" },
    isChanged: ({ gained, lost }) => gained.length + lost.length > 0,
    valueOf: ({ performanceFields }) =>
      listOf(performanceFields.map((id) => performanceFieldOf(id)?.name ?? id)),
  },
  {
    label: { key: "modules.training.detail.movement" },
    isChanged: ({ laterality }) => laterality,
    valueOf: ({ laterality }, say) => say({ key: `modules.training.laterality.${laterality}` }),
  },
  {
    label: { key: "modules.training.editor.loadBasis" },
    isChanged: ({ loadBasis }) => loadBasis,
    valueOf: ({ loadBasis }, say) =>
      loadBasis === null ? "" : say({ key: `modules.training.loadBasis.${loadBasis}` }),
  },
  {
    label: { key: "modules.training.editor.distanceScale" },
    isChanged: ({ distanceScale }) => distanceScale,
    valueOf: ({ distanceScale }, say) =>
      distanceScale === null ? "" : say({ key: `modules.training.distanceScale.${distanceScale}` }),
  },
] as const satisfies readonly {
  label: TrainingText;
  isChanged: (changes: MeaningChanges) => boolean;
  valueOf: (meaning: AdoptedMeaning, say: Say) => string;
}[];

/**
 * What changed in a step's exercise since the step was written, before and now, and what taking
 * it as it is does to the step's targets. Only Use current changes anything.
 */
export function ReviewChangesDialog({ stepId, onClose }: { stepId: string; onClose: () => void }) {
  const say = useTrainingText();
  const text = useText();
  const id = useId();
  const editor = useEditor();
  const step = exerciseAt(editor.draft, stepId);
  if (step === undefined) return null;
  const { changes, now: exercise } = newsOf(editor.view, step);
  if (changes === null || exercise === null) return null;
  const name = editor.nameOf(step);
  const context = contextOf(editor, step);
  const { removed, changed } = valuesAtStake(editor.draft, step.id, exercise);
  const useCurrent = () => {
    editor.changeUndoably((draft) => takeExercise(draft, step.id, exercise), {
      done: { key: "modules.training.routines.libraryChange.done.updated", values: { name } },
      stepId: step.id,
    });
    onClose();
    editor.focusNext(step.id);
  };
  return (
    <Dialog
      title={say({
        key: "modules.training.routines.libraryChange.review.title",
        values: { name },
      })}
      onClose={onClose}
    >
      <p>{say({ key: "modules.training.routines.libraryChange.review.about" })}</p>
      {ATTRIBUTES.filter(({ isChanged }) => isChanged(changes)).map(({ label, valueOf }) => (
        <section key={label.key} aria-labelledby={`${id}-${label.key}`}>
          <h3 id={`${id}-${label.key}`} className="text-base">
            {say(label)}
          </h3>
          <dl className="mt-1 grid grid-cols-2 gap-x-4">
            <div>
              <dt className="text-text-muted text-sm">
                {say({ key: "modules.training.routines.libraryChange.review.before" })}
              </dt>
              <dd>{valueOf(step.meaning, say)}</dd>
            </div>
            <div>
              <dt className="text-text-muted text-sm">
                {say({ key: "modules.training.routines.libraryChange.review.now" })}
              </dt>
              <dd className="font-semibold">{valueOf(exercise, say)}</dd>
            </div>
          </dl>
        </section>
      ))}
      {removed.length > 0 && (
        <section aria-labelledby={`${id}-removed`}>
          <h3 id={`${id}-removed`} className="text-base">
            {say({ key: "modules.training.routines.libraryChange.review.removed" })}
          </h3>
          <StatedTargets targets={removed} context={context} />
        </section>
      )}
      {changed.length > 0 && (
        <section aria-labelledby={`${id}-check`}>
          <h3 id={`${id}-check`} className="text-base">
            {say({ key: "modules.training.routines.libraryChange.review.check" })}
          </h3>
          <p className="text-text-muted text-sm">
            {say({ key: "modules.training.routines.libraryChange.review.check.about" })}
          </p>
          <StatedTargets targets={changed} context={context} />
        </section>
      )}
      {removed.length + changed.length === 0 && (
        <p>{say({ key: "modules.training.routines.libraryChange.review.kept" })}</p>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          {text({ key: "core.actions.cancel" })}
        </Button>
        <Button onClick={useCurrent}>
          {say({ key: "modules.training.routines.libraryChange.review.useCurrent" })}
        </Button>
      </div>
    </Dialog>
  );
}
