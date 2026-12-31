import type { DraftExercise } from "./draft-steps.ts";
import type { Editor } from "./editor-context.ts";
import { keepText, setsField } from "./unusable-text.ts";

/** Opens the sets of `step` to edit one by one. */
export function customizeSets(editor: Editor, step: DraftExercise) {
  // The number of sets has no field of its own once they are edited one by one.
  editor.change((draft) => keepText(draft, setsField(step), null));
  editor.setOpen(step.id, true);
  editor.focusNext(step.id);
}
