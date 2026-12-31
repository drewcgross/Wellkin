import { isNumbered } from "../../../routine/routine-readiness.ts";
import type { TrainingText } from "../../training-text.ts";
import { useEditor } from "./editor-context.ts";
import type { Destination } from "./step-operations.ts";

/** Where the library adds an exercise, in words. */
export function usePlaceText(destination: Destination): {
  isEnd: boolean;
  place: TrainingText;
} {
  const { draft, nameOf } = useEditor();
  const at =
    destination.kind === "after"
      ? draft.steps.findIndex(({ id }) => id === destination.stepId)
      : -1;
  const step = draft.steps[at];
  if (step === undefined) {
    return {
      isEnd: true,
      place: { key: "modules.training.routines.editor.library.end" },
    };
  }
  const name = nameOf(step);
  if (!isNumbered(step)) {
    return {
      isEnd: false,
      place: { key: "modules.training.routines.editor.library.afterStep", values: { name } },
    };
  }
  const values = {
    number: String(draft.steps.slice(0, at + 1).filter(isNumbered).length),
    name,
  };
  return {
    isEnd: false,
    place: { key: "modules.training.routines.editor.library.after", values },
  };
}
