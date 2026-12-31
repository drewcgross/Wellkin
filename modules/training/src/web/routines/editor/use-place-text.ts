import { isNumbered } from "../../../routine/routine-readiness.ts";
import { useTrainingText } from "../../training-text.ts";
import type { DraftStep } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { type Destination, seriesAt } from "./step-operations.ts";

/** Names a step as it reads in `draft`, with its number when it has one: "#1 - Superset". */
export function useStepName(): (draft: Pick<RoutineDraft, "steps">, step: DraftStep) => string {
  const say = useTrainingText();
  const { nameOf } = useEditor();
  return ({ steps }, step) => {
    const name = nameOf(step);
    if (!isNumbered(step)) return name;
    const at = steps.findIndex(({ id }) => id === step.id);
    const number = String(steps.slice(0, at + 1).filter(isNumbered).length);
    return say({
      key: "modules.training.routines.editor.library.after",
      values: { number, name },
    });
  };
}

/** Where the library adds an exercise, in words: the end, a series, or the step it goes after. */
export function usePlaceText(destination: Destination): {
  isEnd: boolean;
  /** Whether it goes into the series named, not after the step named. */
  isInside: boolean;
  place: string;
} {
  const say = useTrainingText();
  const { draft } = useEditor();
  const stepName = useStepName();
  const series = seriesAt(draft, destination);
  if (series !== undefined) return { isEnd: false, isInside: true, place: stepName(draft, series) };
  const step =
    destination.kind === "after"
      ? draft.steps.find(({ id }) => id === destination.stepId)
      : undefined;
  return step === undefined
    ? {
        isEnd: true,
        isInside: false,
        place: say({ key: "modules.training.routines.editor.library.end" }),
      }
    : { isEnd: false, isInside: false, place: stepName(draft, step) };
}
