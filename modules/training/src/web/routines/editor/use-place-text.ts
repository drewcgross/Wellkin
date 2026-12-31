import { isNumbered } from "../../../routine/routine-readiness.ts";
import { useTrainingText } from "../../training-text.ts";
import { useEditor } from "./editor-context.ts";
import type { Destination } from "./step-operations.ts";

/** Where the library adds an exercise, in words: the end, or the step it goes after. */
export function usePlaceText(destination: Destination): { isEnd: boolean; place: string } {
  const say = useTrainingText();
  const { draft, nameOf } = useEditor();
  const at =
    destination.kind === "after"
      ? draft.steps.findIndex(({ id }) => id === destination.stepId)
      : -1;
  const step = draft.steps[at];
  if (step === undefined) {
    return { isEnd: true, place: say({ key: "modules.training.routines.editor.library.end" }) };
  }
  const name = nameOf(step);
  if (!isNumbered(step)) return { isEnd: false, place: name };
  const number = String(draft.steps.slice(0, at + 1).filter(isNumbered).length);
  return {
    isEnd: false,
    place: say({ key: "modules.training.routines.editor.library.after", values: { number, name } }),
  };
}
