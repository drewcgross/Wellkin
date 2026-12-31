import type { Recovery } from "../../../routine/routine-document.ts";
import type { Editor } from "./editor-context.ts";
import { offered } from "./offered.ts";
import { recoveryNoteField } from "./unusable-text.ts";

/** Whether the field `name` of a note shows: there is a note, or the user asked to write one. */
export const isNoteShown = (
  { openNotes }: Pick<Editor, "openNotes">,
  name: string,
  note: string | null | undefined,
): boolean => (note ?? null) !== null || openNotes.has(name);

/** Opens the note `name`, ready to type in. */
export function addNote({ openNote, focusNext }: Editor, name: string) {
  openNote(name);
  focusNext(name);
}

/** Writes a note on the recovery kept under `id`, while it has none. */
export const recoveryNoteItem = (editor: Editor, id: string, recovery: Recovery | null) => {
  const field = recoveryNoteField(id);
  return offered(
    !isNoteShown(editor, field, recovery?.note),
    { key: "modules.training.routines.editor.addRecoveryNote" },
    () => addNote(editor, field),
    { movesFocus: true },
  );
};
